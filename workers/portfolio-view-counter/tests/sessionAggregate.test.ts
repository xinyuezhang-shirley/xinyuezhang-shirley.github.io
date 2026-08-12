import { describe, expect, it } from "vitest";
import {
  buildBaseline,
  buildSessionSummary,
  bucketEventName,
  countMeaningfulSessions,
  deriveSignals,
  shapeDigestAnswers,
  type SessionEvent,
} from "../src/analytics/sessionAggregate";
import { formatDigestNarrative, type DigestPayload } from "../src/analytics/digest";
import { normalizeObservationType } from "../src/analytics/observations";

function ev(
  name: string,
  overrides: Partial<SessionEvent> = {},
): SessionEvent {
  return {
    eventName: name,
    pagePath: "/work/echo",
    createdAt: overrides.createdAt ?? Date.now(),
    metadata: overrides.metadata ?? null,
    ...overrides,
  };
}

describe("bucketEventName", () => {
  it("maps aliases to canonical buckets", () => {
    expect(bucketEventName("page_left")).toBe("page_exited");
    expect(bucketEventName("ask_shirley_question")).toBe("chat_message_sent");
    expect(bucketEventName("active_time")).toBe("engagement_heartbeat");
    expect(bucketEventName("page_viewed")).toBe("page_viewed");
  });
});

describe("buildSessionSummary", () => {
  it("aggregates page views and active time", () => {
    const t0 = 1_700_000_000_000;
    const summary = buildSessionSummary("sess-1", [
      ev("session_started", { createdAt: t0 }),
      ev("page_viewed", { createdAt: t0 + 1000, pagePath: "/" }),
      ev("page_viewed", { createdAt: t0 + 2000, pagePath: "/work" }),
      ev("engagement_heartbeat", {
        createdAt: t0 + 3000,
        metadata: { activeMs: 35_000 },
      }),
    ]);
    expect(summary).not.toBeNull();
    expect(summary!.pageViews).toBe(2);
    expect(summary!.activeMs).toBe(35_000);
    expect(summary!.uniquePages).toEqual(["/", "/work"]);
    // Meaningful: activeMs >= 30s or pageViews >= 3
    expect(summary!.meaningful).toBe(true);
  });

  it("counts ask shirley questions via alias", () => {
    const summary = buildSessionSummary("sess-2", [
      ev("ask_shirley_opened"),
      ev("ask_shirley_question"),
      ev("ask_shirley_question"),
    ]);
    expect(summary!.chatOpened).toBe(true);
    expect(summary!.askShirleyQuestions).toBe(2);
  });

  it("tracks resume, photo, dream, and contact signals", () => {
    const summary = buildSessionSummary("sess-r", [
      ev("page_viewed", { pagePath: "/resume" }),
      ev("resume_opened", { pagePath: "/resume" }),
      ev("photo_opened", { metadata: { photoId: "coast-1" } }),
      ev("dream_interaction", { metadata: { dreamId: "water" } }),
      ev("button_clicked", {
        metadata: { category: "contact", analyticsId: "contact-email" },
      }),
    ]);
    expect(summary!.resumeTouched).toBe(true);
    expect(summary!.photosOpened).toBe(1);
    expect(summary!.dreamInteractions).toBe(1);
    expect(summary!.contactTouched).toBe(true);
    expect(summary!.meaningful).toBe(true);
  });

  it("marks quick abandon sessions", () => {
    const summary = buildSessionSummary("sess-3", [
      ev("page_viewed", { pagePath: "/" }),
      ev("page_left", { metadata: { activeMs: 2000 } }),
    ]);
    expect(summary!.pageViews).toBe(1);
    expect(summary!.activeMs).toBe(2000);
  });
});

describe("deriveSignals", () => {
  it("emits COMMON_QUESTION for multi-session ask usage", () => {
    const a = buildSessionSummary("s1", [
      ev("ask_shirley_question"),
      ev("ask_shirley_question"),
    ])!;
    const b = buildSessionSummary("s2", [ev("ask_shirley_question")])!;
    const signals = deriveSignals([a, b]);
    expect(signals.some((s) => s.type === "COMMON_QUESTION")).toBe(true);
  });

  it("emits HIGH_INTEREST for deep project engagement", () => {
    const summary = buildSessionSummary("s1", [
      ev("project_opened", { metadata: { projectId: "echo" } }),
      ev("project_opened", { metadata: { projectId: "nommi" } }),
    ])!;
    const signals = deriveSignals([summary], buildBaseline([summary]));
    const high = signals.find((s) => s.type === "HIGH_INTEREST");
    expect(high?.smallSample).toBe(true);
    expect(high?.observation).toMatch(/Early signal/i);
  });

  it("detects LOW_ENGAGEMENT quick abandon", () => {
    const summary = buildSessionSummary("s1", [
      ev("page_viewed"),
      ev("page_exited", { metadata: { activeMs: 1000 } }),
    ])!;
    const baseline = buildBaseline([summary, summary, summary, summary, summary]);
    const signals = deriveSignals([summary], baseline);
    expect(signals.some((s) => s.type === "LOW_ENGAGEMENT")).toBe(true);
  });

  it("emits SITE_SUGGESTION with no-rewrite language", () => {
    const summaries = [
      buildSessionSummary("a", [ev("resume_opened", { pagePath: "/resume" })])!,
      buildSessionSummary("b", [ev("resume_opened", { pagePath: "/resume" })])!,
    ];
    const signals = deriveSignals(summaries, buildBaseline(summaries));
    const suggestion = signals.find((s) => s.type === "SITE_SUGGESTION");
    expect(suggestion).toBeTruthy();
    expect(suggestion!.observation).toMatch(/Suggestion only/i);
    expect(suggestion!.observation).toMatch(/do not auto-rewrite/i);
  });
});

describe("shapeDigestAnswers", () => {
  it("answers interest/ignore/paths/resume/questions/abandoned/baseline", () => {
    const summaries = [
      buildSessionSummary("a", [
        ev("page_viewed", { pagePath: "/work/echo" }),
        ev("project_opened", { metadata: { projectId: "echo" } }),
        ev("engagement_heartbeat", { metadata: { activeMs: 90_000 } }),
        ev("ask_shirley_question"),
      ])!,
      buildSessionSummary("b", [
        ev("page_viewed", { pagePath: "/" }),
        ev("page_exited", { metadata: { activeMs: 1500 } }),
      ])!,
      buildSessionSummary("c", [
        ev("page_viewed", { pagePath: "/resume" }),
        ev("resume_opened", { pagePath: "/resume" }),
      ])!,
    ];
    const answers = shapeDigestAnswers({
      summaries,
      topPages: [
        { path: "/work/echo", views: 4 },
        { path: "/resume", views: 2 },
      ],
      baseline: buildBaseline(summaries),
    });
    expect(answers.interest).toMatch(/interest|echo|may indicate/i);
    expect(answers.ignore).toMatch(/quick exit|ignore|may indicate/i);
    expect(answers.paths).toMatch(/\/work\/echo/);
    expect(answers.resumeContact).toMatch(/Resume/);
    expect(answers.questions).toMatch(/Ask Shirley/);
    expect(answers.abandoned).toMatch(/abandon|shallow|uncommon/i);
    expect(answers.baseline).toMatch(/Baseline/);
    expect(answers.smallSample).toBe(true);
  });
});

describe("formatDigestNarrative", () => {
  it("includes structured snapshot sections", () => {
    const summaries = [
      buildSessionSummary("a", [
        ev("page_viewed", { pagePath: "/creative/photography" }),
        ev("photo_opened", { metadata: { photoId: "x" } }),
      ])!,
    ];
    const baseline = buildBaseline(summaries);
    const answers = shapeDigestAnswers({ summaries, baseline });
    const payload: DigestPayload = {
      windowStart: Date.now() - 86_400_000,
      windowEnd: Date.now(),
      sessionCount: 1,
      meaningfulSessionCount: 1,
      totals: {
        pageViews: 1,
        chatOpens: 0,
        chatMessages: 0,
        humanSessions: 1,
        humanViews: 1,
      },
      topPages: [{ path: "/creative/photography", views: 1 }],
      topSources: [{ acquisition: "Direct", sessions: 1 }],
      signals: deriveSignals(summaries, baseline),
      answers,
      baseline,
      smallSample: true,
    };
    const text = formatDigestNarrative(payload);
    expect(text).toMatch(/Interest:/);
    expect(text).toMatch(/Ignore:/);
    expect(text).toMatch(/Resume \/ contact:/);
    expect(text).toMatch(/must not autonomously rewrite/i);
  });
});

describe("normalizeObservationType", () => {
  it("maps legacy types to canonical owner types", () => {
    expect(normalizeObservationType("HIGH_INTEREST_PAGE")).toBe("HIGH_INTEREST");
    expect(normalizeObservationType("QUICK_ABANDON")).toBe("LOW_ENGAGEMENT");
    expect(normalizeObservationType("SITE_SUGGESTION")).toBe("SITE_SUGGESTION");
  });
});

describe("countMeaningfulSessions", () => {
  it("counts sessions flagged meaningful", () => {
    const a = buildSessionSummary("a", [ev("page_viewed")])!;
    const b = buildSessionSummary("b", [
      ev("page_viewed"),
      ev("project_opened", { metadata: { projectId: "x" } }),
    ])!;
    expect(countMeaningfulSessions([a, b])).toBe(1);
  });
});
