import { describe, expect, it } from "vitest";
import { searchChatGptExport } from "../src/connectors/chatgptExport";
import { getConnector, listConnectors, preventPathTraversal } from "../src/connectors/registry";
import { TOOL_REGISTRY, executeTool } from "../src/tools/registry";

describe("preventPathTraversal", () => {
  it("allows paths under the allowlist base", () => {
    expect(preventPathTraversal("/Users/shirley/notes", "/Users/shirley/notes/daily.md")).toBe(
      true,
    );
    expect(preventPathTraversal("/Users/shirley/notes", "/Users/shirley/notes")).toBe(true);
  });

  it("blocks parent traversal and absolute escapes", () => {
    expect(
      preventPathTraversal("/Users/shirley/notes", "/Users/shirley/notes/../secrets.txt"),
    ).toBe(false);
    expect(preventPathTraversal("/Users/shirley/notes", "/Users/shirley/other/file.txt")).toBe(
      false,
    );
    expect(preventPathTraversal("/Users/shirley/notes", "../../etc/passwd")).toBe(false);
  });

  it("rejects empty or null-byte paths", () => {
    expect(preventPathTraversal("", "/Users/shirley/notes/a.md")).toBe(false);
    expect(preventPathTraversal("/Users/shirley/notes", "")).toBe(false);
    expect(preventPathTraversal("/Users/shirley/notes", "a\0b")).toBe(false);
  });
});

describe("connector registry", () => {
  it("defaults all connectors to disabled", () => {
    const connectors = listConnectors({});
    expect(connectors.length).toBeGreaterThan(0);
    expect(connectors.every((c) => c.enabled === false)).toBe(true);
    expect(connectors.every((c) => c.ownerOnly === true)).toBe(true);
    expect(connectors.every((c) => c.permissions.includes("read"))).toBe(true);
  });

  it("enables only names listed in CONNECTORS_ENABLED", () => {
    const chatgpt = getConnector({ CONNECTORS_ENABLED: "chatgpt_export,drive" }, "chatgpt_export");
    const drive = getConnector({ CONNECTORS_ENABLED: "chatgpt_export,drive" }, "drive");
    const notes = getConnector({ CONNECTORS_ENABLED: "chatgpt_export,drive" }, "notes_export");
    expect(chatgpt?.enabled).toBe(true);
    expect(drive?.enabled).toBe(true);
    expect(notes?.enabled).toBe(false);
  });
});

describe("connector search stubs", () => {
  it("returns empty results when connector is disabled", async () => {
    const rows = await searchChatGptExport({}, {} as D1Database, "hello", 5);
    expect(rows).toEqual([]);
  });
});

describe("search_connector_documents tool", () => {
  it("is owner-only", () => {
    expect(TOOL_REGISTRY.search_connector_documents.allowedRoles).toEqual(["owner"]);
  });

  it("rejects public role", async () => {
    const result = await executeTool(
      "search_connector_documents",
      { connector: "chatgpt_export", query: "test" },
      {
        db: {} as D1Database,
        role: "public",
        userId: null,
        conversationId: null,
      },
    );
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/tool_forbidden|forbidden/);
  });

  it("returns empty documents when connector disabled", async () => {
    const result = await executeTool(
      "search_connector_documents",
      { connector: "chatgpt_export", query: "test" },
      {
        db: {} as D1Database,
        role: "owner",
        userId: "usr_x",
        conversationId: null,
        connectorsEnabled: "",
      },
    );
    expect(result.ok).toBe(true);
    expect(result.data).toEqual({
      connector: "chatgpt_export",
      enabled: false,
      documents: [],
    });
  });
});
