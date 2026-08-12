import { describe, expect, it, vi } from "vitest";
import { handleSiriThoughtsApi } from "../src/archive/siriApi";

const ALLOWED = "https://shirleyxzhang.com";
const TOKEN = "test-token-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

function json(
  body: unknown,
  status: number,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function makeEnv(overrides: Record<string, unknown> = {}) {
  const prepare = vi.fn((sql: string) => {
    const binder = {
      bind: vi.fn(() => binder),
      first: vi.fn(async () => {
        if (sql.includes("FROM users")) {
          return { id: "usr_1", username: "shirley", password_hash: "$2a$12$x" };
        }
        if (sql.includes("FROM rate_limits")) return null;
        return null;
      }),
      run: vi.fn(async () => ({ success: true })),
      all: vi.fn(async () => ({ results: [] })),
    };
    return binder;
  });

  return {
    DB: { prepare } as unknown as D1Database,
    ALLOWED_ORIGIN: ALLOWED,
    THOUGHTS_API_TOKEN: TOKEN,
    OWNER_PASSWORD_HASH: "$2a$12$abcdefghijklmnopqrstuv",
    ...overrides,
  };
}

async function postThought(body: unknown, auth = true) {
  return handleSiriThoughtsApi(
    new Request("https://worker.test/api/thoughts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: `Bearer ${TOKEN}` } : {}),
      },
      body: JSON.stringify(body),
    }),
    makeEnv(),
    (b, s) => json(b, s),
    "/api/thoughts",
  );
}

describe("Siri thoughts API auth + validation", () => {
  it("rejects missing token", async () => {
    const res = await postThought({ content: "x" }, false);
    expect(res?.status).toBe(401);
    const body = (await res!.json()) as { success: boolean; error: { code: string } };
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects invalid token with generic message", async () => {
    const res = await handleSiriThoughtsApi(
      new Request("https://worker.test/api/thoughts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer wrong-token-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
        },
        body: JSON.stringify({ content: "x" }),
      }),
      makeEnv(),
      (b, s) => json(b, s),
      "/api/thoughts",
    );
    expect(res?.status).toBe(401);
    const body = (await res!.json()) as { error: { message: string } };
    expect(body.error.message).toBe("Missing or invalid credentials.");
  });

  it("rejects empty content", async () => {
    const res = await postThought({ content: "   " });
    expect(res?.status).toBe(400);
    const body = (await res!.json()) as { error: { code: string } };
    expect(body.error.code).toBe("INVALID_REQUEST");
  });

  it("rejects missing content", async () => {
    const res = await postThought({});
    expect(res?.status).toBe(400);
  });

  it("rejects excessive content length", async () => {
    const res = await postThought({ content: "a".repeat(10_001) });
    expect(res?.status).toBe(400);
  });

  it("rejects invalid visibility", async () => {
    const res = await postThought({ content: "ok", visibility: "passing" });
    expect(res?.status).toBe(400);
  });

  it("rejects invalid source", async () => {
    const res = await postThought({ content: "ok", source: "telegram" });
    expect(res?.status).toBe(400);
  });

  it("returns 503 when token secret unset", async () => {
    const res = await handleSiriThoughtsApi(
      new Request("https://worker.test/api/thoughts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${TOKEN}`,
        },
        body: JSON.stringify({ content: "x" }),
      }),
      makeEnv({ THOUGHTS_API_TOKEN: "", THOUGHTS_API_TOKENS: "" }),
      (b, s) => json(b, s),
      "/api/thoughts",
    );
    expect(res?.status).toBe(503);
  });

  it("ignores public/encounter paths", async () => {
    const pub = await handleSiriThoughtsApi(
      new Request("https://worker.test/api/thoughts/public"),
      makeEnv(),
      (b, s) => json(b, s),
      "/api/thoughts/public",
    );
    expect(pub).toBeNull();
  });
});
