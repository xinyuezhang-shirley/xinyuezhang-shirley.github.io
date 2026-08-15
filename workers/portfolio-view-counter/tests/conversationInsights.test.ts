import { describe, expect, it } from "vitest";
import { formatConversationInsights } from "../src/analytics/conversationInsights";

describe("conversation insights", () => {
  it("formats owner-facing counts and redacted excerpts", () => {
    const text = formatConversationInsights({
      conversationCount: 3,
      userMessageCount: 8,
      averageUserMessages: 2.7,
      longestConversationMessages: 4,
      recentQuestions: [
        { content: "how did Shirley make Nommi?", createdAt: 1, pagePath: "/work/nommi" },
      ],
    });
    expect(text).toContain("Conversations: 3");
    expect(text).toContain("Average visitor messages per conversation: 2.7");
    expect(text).toContain("how did Shirley make Nommi?");
  });

  it("does not invent questions for an empty period", () => {
    const text = formatConversationInsights({
      conversationCount: 0,
      userMessageCount: 0,
      averageUserMessages: 0,
      longestConversationMessages: 0,
      recentQuestions: [],
    });
    expect(text).toContain("No stored visitor questions");
  });
});
