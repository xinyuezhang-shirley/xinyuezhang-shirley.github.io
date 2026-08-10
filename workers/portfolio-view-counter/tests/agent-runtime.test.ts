import { describe, expect, it } from "vitest";
import { canAccessDomain } from "../src/agent/permissions";
import { keywordSearchDocuments } from "../src/agent/documentIndex";
import { classifyIntent } from "../src/agent/intent";
import { estimateCost, pickModel } from "../src/agent/modelRouter";
import { createRequestId } from "../src/agent/observability";
import { runAskShirleyAgent } from "../src/agent/runtime";

describe("agent permissions", () => {
  it("allows public role for public site domains", () => {
    expect(canAccessDomain("public", "PUBLIC_SITE")).toBe(true);
    expect(canAccessDomain("public", "VISITOR_SESSION")).toBe(true);
    expect(canAccessDomain("public", "VISITOR_PUBLIC")).toBe(true);
  });

  it("blocks public role from owner-private and analytics", () => {
    expect(canAccessDomain("public", "OWNER_PRIVATE")).toBe(false);
    expect(canAccessDomain("public", "ANALYTICS")).toBe(false);
  });

  it("allows owner role for all domains", () => {
    expect(canAccessDomain("owner", "OWNER_PRIVATE")).toBe(true);
    expect(canAccessDomain("owner", "ANALYTICS")).toBe(true);
    expect(canAccessDomain("owner", "PUBLIC_SITE")).toBe(true);
  });
});

describe("document index keyword search", () => {
  it("finds Nommi from knowledge", () => {
    const hits = keywordSearchDocuments("Nommi campus food recommendations");
    expect(hits.some((h) => h.doc.id === "nommi")).toBe(true);
    expect(hits[0]?.provenance.sourceType).toBe("site_document");
  });

  it("finds Tesla brake health from knowledge", () => {
    const hits = keywordSearchDocuments("Tesla brake health telemetry");
    expect(hits.some((h) => h.doc.id === "tesla")).toBe(true);
  });

  it("finds MuseLab from knowledge", () => {
    const hits = keywordSearchDocuments("MuseLab poetry workshop critique");
    expect(hits.some((h) => h.doc.id === "muselab")).toBe(true);
  });
});

describe("intent classification", () => {
  it("classifies casual greetings as low complexity", () => {
    const intent = classifyIntent("hey!", "public");
    expect(intent.kind).toBe("casual");
    expect(intent.complexity).toBe("low");
    expect(intent.needsRetrieval).toBe(false);
  });

  it("classifies project questions with retrieval", () => {
    const intent = classifyIntent("tell me about Echo poetry", "public");
    expect(intent.kind).toBe("project");
    expect(intent.needsRetrieval).toBe(true);
  });

  it("classifies owner actions only for owner role", () => {
    const publicIntent = classifyIntent("remember that I prefer tea", "public");
    expect(publicIntent.kind).not.toBe("owner_action");

    const ownerIntent = classifyIntent("remember that I prefer tea", "owner");
    expect(ownerIntent.kind).toBe("owner_action");
    expect(ownerIntent.needsTools).toBe(true);
  });

  it("routes high complexity to strong tier", () => {
    const intent = classifyIntent(
      "walk me through how Differ compares perspectives across Chicago neighborhoods in detail",
      "public",
    );
    const model = pickModel({ complexity: intent.complexity, kind: intent.kind });
    expect(intent.complexity).toBe("high");
    expect(model.tier).toBe("strong");
  });
});

describe("observability + cost", () => {
  it("creates request ids with as_ prefix", () => {
    expect(createRequestId().startsWith("as_")).toBe(true);
  });

  it("estimates cost for known models", () => {
    const cost = estimateCost(
      { inputTokens: 1_000_000, outputTokens: 1_000_000 },
      "gpt-4.1-mini",
    );
    expect(cost).toBeGreaterThan(0);
  });
});

describe("runAskShirleyAgent", () => {
  it("returns requestId, public provenance sources, and model choice", async () => {
    const result = await runAskShirleyAgent({
      message: "tell me about Nommi campus food",
      history: [],
      role: "public",
      userId: null,
      env: {},
      toolRunner: async () => ({ results: [], promptBlock: "", citations: [] }),
    });
    expect(result.requestId.startsWith("as_")).toBe(true);
    expect(result.sources.every((s) => s.visibility === "public")).toBe(true);
    expect(result.sources.some((s) => s.sourceId === "nommi")).toBe(true);
    expect(result.modelChoice.modelId).toBeTruthy();
    expect(result.debug.requestId).toBe(result.requestId);
  });
});
