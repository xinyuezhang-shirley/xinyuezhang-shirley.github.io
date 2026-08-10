/**
 * Deterministic session summarization + interest signals.
 * Pure functions only — safe for unit tests without D1.
 *
 * Observation types are owner-facing suggestions/signals only.
 * Ask Shirley must NOT autonomously rewrite production content from these.
 */

export const OBSERVATION_TYPES = [
  "HIGH_INTEREST",
  "LOW_ENGAGEMENT",
  "COMMON_QUESTION",
  "CONTENT_GAP",
  "NAVIGATION_PATTERN",
  "FAILED_INTERACTION",
  "SITE_SUGGESTION",
] as const;

export type ObservationType = (typeof OBSERVATION_TYPES)[number];

export type SessionEvent = {
  eventName: string;
  pagePath: string;
  createdAt: number;
  metadata?: Record<string, unknown> | null;
};

export type SessionSummary = {
  sessionId: string;
  startedAt: number;
  endedAt: number | null;
  pageViews: number;
  uniquePages: string[];
  activeMs: number;
  maxScrollDepth: number;
  projectsOpened: string[];
  photosOpened: number;
  thoughtsOpened: number;
  askShirleyQuestions: number;
  chatOpened: boolean;
  chatErrors: number;
  externalLinks: number;
  resumeTouched: boolean;
  contactTouched: boolean;
  dreamInteractions: number;
  easterEggs: number;
  meaningful: boolean;
};

export type InterestSignal = {
  type: ObservationType;
  observation: string;
  confidence: number;
  supportingMetrics: Record<string, unknown>;
  smallSample: boolean;
};

export type SignalBaseline = {
  sessionCount: number;
  medianActiveMs: number;
  medianPageViews: number;
};

const MEANINGFUL_EVENT_NAMES = new Set([
  "project_opened",
  "project_interacted",
  "thought_opened",
  "visitor_thought_submitted",
  "chat_opened",
  "ask_shirley_opened",
  "chat_message_sent",
  "ask_shirley_question",
  "resume_opened",
  "resume_downloaded",
  "file_downloaded",
  "dream_interaction",
  "easter_egg_found",
  "interaction_completed",
  "photo_opened",
]);

function metaNum(meta: Record<string, unknown> | null | undefined, key: string): number {
  const v = meta?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function metaStr(meta: Record<string, unknown> | null | undefined, key: string): string | null {
  const v = meta?.[key];
  return typeof v === "string" && v.length > 0 ? v : null;
}

function hedge(smallSample: boolean, text: string): string {
  return smallSample ? `Early signal (small sample): ${text}` : text;
}

/** Collapse alias event names to canonical buckets for summarization. */
export function bucketEventName(name: string): string {
  switch (name) {
    case "page_left":
      return "page_exited";
    case "ask_shirley_opened":
      return "chat_opened";
    case "ask_shirley_question":
      return "chat_message_sent";
    case "external_link_clicked":
      return "external_link_opened";
    case "resume_downloaded":
      return "file_downloaded";
    case "active_time":
      return "engagement_heartbeat";
    default:
      return name;
  }
}

export function buildSessionSummary(
  sessionId: string,
  events: SessionEvent[],
): SessionSummary | null {
  if (!events.length) return null;

  const sorted = [...events].sort((a, b) => a.createdAt - b.createdAt);
  const uniquePages = new Set<string>();
  let activeMs = 0;
  let maxScrollDepth = 0;
  const projectsOpened = new Set<string>();
  let photosOpened = 0;
  let thoughtsOpened = 0;
  let askShirleyQuestions = 0;
  let chatOpened = false;
  let chatErrors = 0;
  let externalLinks = 0;
  let resumeTouched = false;
  let contactTouched = false;
  let dreamInteractions = 0;
  let easterEggs = 0;
  let pageViews = 0;
  let meaningful = false;

  for (const ev of sorted) {
    const name = bucketEventName(ev.eventName);
    const meta = ev.metadata ?? null;
    const path = ev.pagePath || "";

    if (name === "page_viewed") {
      pageViews++;
      uniquePages.add(path);
      if (path === "/resume" || path.startsWith("/resume?")) resumeTouched = true;
    }
    if (name === "engagement_heartbeat" || name === "page_exited") {
      activeMs += metaNum(meta, "activeMs");
    }
    if (name === "scroll_depth") {
      maxScrollDepth = Math.max(maxScrollDepth, metaNum(meta, "scrollDepth"));
    }
    if (name === "project_opened" || name === "project_interacted") {
      const pid = metaStr(meta, "projectId") || metaStr(meta, "analyticsId");
      if (pid) projectsOpened.add(pid);
    }
    if (name === "photo_opened") photosOpened++;
    if (name === "thought_opened") thoughtsOpened++;
    if (name === "chat_message_sent") askShirleyQuestions++;
    if (name === "chat_opened") chatOpened = true;
    if (name === "chat_error") chatErrors++;
    if (name === "external_link_opened") externalLinks++;
    if (name === "resume_opened") resumeTouched = true;
    if (name === "file_downloaded") {
      const cat = metaStr(meta, "category");
      const id = metaStr(meta, "analyticsId");
      if (cat === "resume" || id?.includes("resume")) resumeTouched = true;
    }
    if (name === "button_clicked" || name === "link_clicked") {
      const cat = metaStr(meta, "category");
      const id = metaStr(meta, "analyticsId");
      if (cat === "contact" || id?.includes("contact")) contactTouched = true;
    }
    if (name === "dream_interaction") dreamInteractions++;
    if (name === "easter_egg_found") easterEggs++;

    if (MEANINGFUL_EVENT_NAMES.has(ev.eventName) || MEANINGFUL_EVENT_NAMES.has(name)) {
      meaningful = true;
    }
    if (activeMs >= 30_000 || pageViews >= 3) meaningful = true;
  }

  return {
    sessionId,
    startedAt: sorted[0]!.createdAt,
    endedAt: sorted[sorted.length - 1]!.createdAt,
    pageViews,
    uniquePages: [...uniquePages],
    activeMs,
    maxScrollDepth,
    projectsOpened: [...projectsOpened],
    photosOpened,
    thoughtsOpened,
    askShirleyQuestions,
    chatOpened,
    chatErrors,
    externalLinks,
    resumeTouched,
    contactTouched,
    dreamInteractions,
    easterEggs,
    meaningful,
  };
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export function buildBaseline(summaries: SessionSummary[]): SignalBaseline {
  return {
    sessionCount: summaries.length,
    medianActiveMs: median(summaries.map((s) => s.activeMs)),
    medianPageViews: median(summaries.map((s) => s.pageViews)),
  };
}

function pushSignal(
  signals: InterestSignal[],
  seen: Set<string>,
  sig: InterestSignal,
  dedupeKey: string,
): void {
  if (seen.has(dedupeKey)) return;
  seen.add(dedupeKey);
  signals.push(sig);
}

/** Derive owner-facing interest signals from one or more session summaries. */
export function deriveSignals(
  summaries: SessionSummary[],
  baseline?: SignalBaseline,
): InterestSignal[] {
  const signals: InterestSignal[] = [];
  const seen = new Set<string>();
  const base = baseline ?? buildBaseline(summaries);
  const smallSample = base.sessionCount < 5;

  for (const s of summaries) {
    if (
      s.activeMs >= 120_000 ||
      s.maxScrollDepth >= 75 ||
      s.projectsOpened.length >= 2 ||
      s.photosOpened >= 2 ||
      s.dreamInteractions >= 1 ||
      s.thoughtsOpened >= 1 ||
      (s.resumeTouched && s.activeMs >= 20_000)
    ) {
      const focus =
        s.projectsOpened[0] ||
        s.uniquePages.find((p) => p !== "/") ||
        s.uniquePages[0] ||
        "/";
      pushSignal(signals, seen, {
        type: "HIGH_INTEREST",
        observation: hedge(
          smallSample,
          `A visitor showed sustained interest around ${focus}.`,
        ),
        confidence: smallSample ? 0.45 : 0.74,
        supportingMetrics: {
          sessionId: s.sessionId,
          activeMs: s.activeMs,
          maxScrollDepth: s.maxScrollDepth,
          projects: s.projectsOpened,
          photosOpened: s.photosOpened,
          dreams: s.dreamInteractions,
          thoughtsOpened: s.thoughtsOpened,
          page: focus,
        },
        smallSample,
      }, `HIGH_INTEREST:${s.sessionId}`);
    }

    if (
      s.pageViews <= 1 &&
      s.activeMs < 8_000 &&
      !s.chatOpened &&
      s.projectsOpened.length === 0 &&
      s.photosOpened === 0
    ) {
      pushSignal(signals, seen, {
        type: "LOW_ENGAGEMENT",
        observation: hedge(
          smallSample,
          "A visit ended quickly with little exploration.",
        ),
        confidence: smallSample ? 0.4 : 0.65,
        supportingMetrics: {
          sessionId: s.sessionId,
          activeMs: s.activeMs,
          pageViews: s.pageViews,
        },
        smallSample,
      }, `LOW_ENGAGEMENT:${s.sessionId}`);
    }

    if (s.chatErrors >= 1) {
      pushSignal(signals, seen, {
        type: "FAILED_INTERACTION",
        observation: hedge(
          smallSample,
          "Ask Shirley reported an error during a visit.",
        ),
        confidence: smallSample ? 0.5 : 0.7,
        supportingMetrics: {
          sessionId: s.sessionId,
          chatErrors: s.chatErrors,
        },
        smallSample,
      }, `FAILED_INTERACTION:${s.sessionId}`);
    }
  }

  const totalQuestions = summaries.reduce((n, s) => n + s.askShirleyQuestions, 0);
  const sessionsWithQuestions = summaries.filter((s) => s.askShirleyQuestions > 0).length;
  if (totalQuestions >= 3 || sessionsWithQuestions >= 2) {
    pushSignal(signals, seen, {
      type: "COMMON_QUESTION",
      observation: hedge(
        smallSample,
        `Ask Shirley was used across ${sessionsWithQuestions} visit(s) (${totalQuestions} questions). Themes may be repeating — review redacted visitor questions in Insights.`,
      ),
      confidence: smallSample ? 0.42 : 0.7,
      supportingMetrics: { totalQuestions, sessionsWithQuestions },
      smallSample,
    }, "COMMON_QUESTION:cohort");
  }

  const pageCounts = new Map<string, { views: number; deep: number }>();
  for (const s of summaries) {
    for (const p of s.uniquePages) {
      const row = pageCounts.get(p) || { views: 0, deep: 0 };
      row.views++;
      if (s.activeMs >= 45_000 || s.maxScrollDepth >= 50) row.deep++;
      pageCounts.set(p, row);
    }
  }
  for (const [path, row] of pageCounts) {
    if (row.views >= 3 && row.deep === 0 && path !== "/") {
      pushSignal(signals, seen, {
        type: "CONTENT_GAP",
        observation: hedge(
          smallSample,
          `${path} was opened several times but rarely held attention — may indicate a content or orientation gap.`,
        ),
        confidence: smallSample ? 0.38 : 0.62,
        supportingMetrics: { path, views: row.views, deep: row.deep },
        smallSample,
      }, `CONTENT_GAP:${path}`);
    }
  }

  const pathPairs = new Map<string, number>();
  for (const s of summaries) {
    if (s.uniquePages.length < 2) continue;
    for (let i = 0; i < s.uniquePages.length - 1; i++) {
      const pair = `${s.uniquePages[i]} → ${s.uniquePages[i + 1]}`;
      pathPairs.set(pair, (pathPairs.get(pair) || 0) + 1);
    }
  }
  const topPair = [...pathPairs.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topPair && topPair[1] >= 2) {
    pushSignal(signals, seen, {
      type: "NAVIGATION_PATTERN",
      observation: hedge(
        smallSample,
        `A recurring path appears: ${topPair[0]} (${topPair[1]} times).`,
      ),
      confidence: smallSample ? 0.4 : 0.68,
      supportingMetrics: { path: topPair[0], count: topPair[1] },
      smallSample,
    }, `NAVIGATION_PATTERN:${topPair[0]}`);
  }

  const resumeSessions = summaries.filter((s) => s.resumeTouched).length;
  const highInterestProjects = new Set(
    summaries.flatMap((s) => s.projectsOpened),
  );
  if (resumeSessions >= 2 || highInterestProjects.size >= 2) {
    const suggestion = resumeSessions >= 2
      ? "Resume/contact interest appeared more than once — consider whether the resume path is easy to find from high-interest rooms."
      : `Multiple projects drew attention (${[...highInterestProjects].slice(0, 4).join(", ")}) — consider featuring one more clearly on the home path.`;
    pushSignal(signals, seen, {
      type: "SITE_SUGGESTION",
      observation: hedge(
        smallSample,
        `${suggestion} (Suggestion only — do not auto-rewrite production content.)`,
      ),
      confidence: smallSample ? 0.35 : 0.55,
      supportingMetrics: {
        resumeSessions,
        projects: [...highInterestProjects].slice(0, 8),
        autonomyNote: "owner_approval_required",
      },
      smallSample,
    }, "SITE_SUGGESTION:cohort");
  }

  return signals;
}

export function countMeaningfulSessions(summaries: SessionSummary[]): number {
  return summaries.filter((s) => s.meaningful).length;
}

/** Structured digest answers — deterministic, careful with small samples. */
export type DigestAnswers = {
  interest: string;
  ignore: string;
  paths: string;
  resumeContact: string;
  questions: string;
  abandoned: string;
  baseline: string;
  smallSample: boolean;
};

export function shapeDigestAnswers(input: {
  summaries: SessionSummary[];
  topPages?: { path: string; views: number }[];
  baseline?: SignalBaseline;
}): DigestAnswers {
  const summaries = input.summaries;
  const baseline = input.baseline ?? buildBaseline(summaries);
  const smallSample = baseline.sessionCount < 5;
  const hedgeWord = smallSample ? "may indicate" : "suggests";
  const caveat = smallSample
    ? " Too little data to treat this as a firm conclusion."
    : "";

  const byActive = [...summaries].sort((a, b) => b.activeMs - a.activeMs);
  const topInterest = byActive[0];
  const interestFocus =
    topInterest?.projectsOpened[0] ||
    topInterest?.uniquePages.find((p) => p !== "/") ||
    input.topPages?.[0]?.path ||
    null;
  const interest = interestFocus
    ? `${hedgeWord[0]!.toUpperCase()}${hedgeWord.slice(1)} interest around ${interestFocus} (median active ${Math.round(baseline.medianActiveMs / 1000)}s).${caveat}`
    : `No clear interest hotspot yet.${caveat}`;

  const bounce = summaries.filter(
    (s) => s.pageViews <= 1 && s.activeMs < 8_000 && !s.chatOpened,
  ).length;
  const ignore = bounce
    ? `${hedgeWord[0]!.toUpperCase()}${hedgeWord.slice(1)} ${bounce} quick exit(s) with little exploration.${caveat}`
    : `No strong ignore/bounce pattern in this window.${caveat}`;

  const pathsFromTop = (input.topPages || [])
    .slice(0, 5)
    .map((p) => `${p.path} (${p.views})`)
    .join("; ");
  const paths = pathsFromTop
    ? `Most viewed paths: ${pathsFromTop}.${caveat}`
    : `Path mix is sparse so far.${caveat}`;

  const resumeN = summaries.filter((s) => s.resumeTouched).length;
  const contactN = summaries.filter((s) => s.contactTouched).length;
  const resumeContact =
    resumeN || contactN
      ? `Resume engaged in ${resumeN} visit(s); contact controls in ${contactN}.${caveat}`
      : `Little or no resume/contact engagement yet.${caveat}`;

  const qSessions = summaries.filter((s) => s.askShirleyQuestions > 0).length;
  const qTotal = summaries.reduce((n, s) => n + s.askShirleyQuestions, 0);
  const questions =
    qTotal > 0
      ? `Ask Shirley: ${qTotal} question(s) across ${qSessions} visit(s). Review redacted transcripts in Insights for themes.${caveat}`
      : `Ask Shirley was rarely or never used in this window.${caveat}`;

  const abandoned = bounce
    ? `${hedgeWord[0]!.toUpperCase()}${hedgeWord.slice(1)} abandoned exploration after a single shallow page in ${bounce} visit(s).${caveat}`
    : `Abandoned/shallow exits look uncommon relative to this sample.${caveat}`;

  const baselineLine = smallSample
    ? `Baseline (early): ${baseline.sessionCount} session(s), median ${Math.round(baseline.medianActiveMs / 1000)}s active, median ${baseline.medianPageViews} page views. Comparisons are provisional.`
    : `Baseline: ${baseline.sessionCount} sessions, median ${Math.round(baseline.medianActiveMs / 1000)}s active, median ${baseline.medianPageViews} page views.`;

  return {
    interest,
    ignore,
    paths,
    resumeContact,
    questions,
    abandoned,
    baseline: baselineLine,
    smallSample,
  };
}
