import { describe, expect, it, vi } from "vitest";
import {
  CONTENT_MAX,
  CONTENT_MIN,
  createVisitorThought,
  listPublicDeskItems,
  moderateVisitorThought,
  sanitizeContent,
  sanitizeDisplayName,
  validateVisitorThought,
  type VisitorThoughtRow,
} from "../src/archive/visitorThoughts";

describe("visitor thought sanitize + validate", () => {
  it("strips HTML tags and trims", () => {
    expect(sanitizeContent("  <b>hello</b> world  ")).toBe("hello world");
    expect(sanitizeContent("<script>alert(1)</script>safe text here!!")).toBe(
      "alert(1)safe text here!!",
    );
  });

  it("rejects empty content after sanitize", () => {
    const result = validateVisitorThought("<p></p>   ");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("empty");
  });

  it("rejects content shorter than minimum", () => {
    const result = validateVisitorThought("too short");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("too_short");
  });

  it("rejects content longer than maximum", () => {
    const result = validateVisitorThought("x".repeat(CONTENT_MAX + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("too_long");
  });

  it("accepts valid content at boundaries", () => {
    const min = validateVisitorThought("a".repeat(CONTENT_MIN));
    expect(min.ok).toBe(true);
    const max = validateVisitorThought("b".repeat(CONTENT_MAX));
    expect(max.ok).toBe(true);
  });

  it("sanitizes and caps display name", () => {
    expect(sanitizeDisplayName("  Ada  ")).toBe("Ada");
    expect(sanitizeDisplayName("<em>Bot</em>")).toBe("Bot");
    expect(sanitizeDisplayName("x".repeat(50))!.length).toBe(40);
    expect(sanitizeDisplayName("   ")).toBeNull();
  });

  it("rejects display name that becomes empty after sanitize", () => {
    const result = validateVisitorThought("a".repeat(CONTENT_MIN), "<>");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_name");
  });
});

describe("visitor thought moderation flow", () => {
  type Store = Map<string, VisitorThoughtRow>;

  function makeMockDb(store: Store): D1Database {
    const prepare = vi.fn((sql: string) => {
      const state = { binds: [] as unknown[] };
      const binder = {
        bind: vi.fn((...args: unknown[]) => {
          state.binds = args;
          return binder;
        }),
        first: vi.fn(async () => {
          if (sql.includes("SELECT * FROM visitor_thoughts WHERE id = ?")) {
            const id = state.binds[0] as string;
            return store.get(id) ?? null;
          }
          return null;
        }),
        run: vi.fn(async () => {
          if (sql.includes("INSERT INTO visitor_thoughts")) {
            const [id, content, displayName, createdAt, ipHash, uaHash] =
              state.binds as [string, string, string | null, number, string, string];
            store.set(id, {
              id,
              content,
              display_name: displayName,
              moderation_status: "pending",
              moderation_reason: null,
              created_at: createdAt,
              moderated_at: null,
              moderated_by: null,
              ip_hash: ipHash,
              user_agent_hash: uaHash,
            });
          }
          if (sql.includes("UPDATE visitor_thoughts")) {
            const [status, reason, moderatedAt, moderatedBy, id] = state.binds as [
              string,
              string | null,
              number,
              string,
              string,
            ];
            const row = store.get(id);
            if (row) {
              store.set(id, {
                ...row,
                moderation_status: status as VisitorThoughtRow["moderation_status"],
                moderation_reason: reason,
                moderated_at: moderatedAt,
                moderated_by: moderatedBy,
              });
            }
          }
          return { success: true };
        }),
        all: vi.fn(async () => {
          if (
            sql.includes("moderation_status = 'approved'") ||
            sql.includes("moderation_status = ?")
          ) {
            const rows = [...store.values()].filter(
              (r) => r.moderation_status === "approved",
            );
            return { results: rows };
          }
          if (sql.includes("visibility IN")) {
            return { results: [] };
          }
          return { results: [] };
        }),
      };
      return binder;
    });
    return { prepare } as unknown as D1Database;
  }

  it("creates pending thought and approves it", async () => {
    const store: Store = new Map();
    const db = makeMockDb(store);

    const created = await createVisitorThought(db, {
      content: "A visitor note left on the foyer desk.",
      displayName: "Guest",
      ipHash: "iphash",
      uaHash: "uahash",
    });
    expect(created.status).toBe("pending");
    expect(store.get(created.id)?.moderation_status).toBe("pending");

    const approved = await moderateVisitorThought(db, created.id, "approve", {
      moderatedBy: "usr_owner",
    });
    expect(approved.moderation_status).toBe("approved");
    expect(approved.moderated_at).not.toBeNull();
  });

  it("lists approved visitor items on public desk", async () => {
    const store: Store = new Map();
    const db = makeMockDb(store);

    const { id } = await createVisitorThought(db, {
      content: "Another note for the public foyer desk.",
    });
    await moderateVisitorThought(db, id, "approve");

    const items = await listPublicDeskItems(db, { filter: "visitors", limit: 10 });
    expect(items).toHaveLength(1);
    expect(items[0]?.author_kind).toBe("visitor");
    expect(items[0]?.text).toContain("foyer desk");
  });

  it("rejects double moderation", async () => {
    const store: Store = new Map();
    const db = makeMockDb(store);
    const { id } = await createVisitorThought(db, {
      content: "Moderation should only happen once per note.",
    });
    await moderateVisitorThought(db, id, "reject", { reason: "spam" });
    await expect(moderateVisitorThought(db, id, "approve")).rejects.toThrow(
      "already_moderated",
    );
  });
});
