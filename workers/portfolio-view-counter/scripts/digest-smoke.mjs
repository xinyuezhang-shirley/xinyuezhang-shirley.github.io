/**
 * Node smoke for session aggregate + digest shaping (no vitest / D1).
 * Run: node scripts/digest-smoke.mjs
 */
import { build } from "esbuild";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const digestEntry = path.join(os.tmpdir(), `digest-entry-${Date.now()}.ts`);
const outfile = path.join(os.tmpdir(), `digest-smoke-${Date.now()}.mjs`);

fs.writeFileSync(
  digestEntry,
  `
export {
  shapeDigestAnswers,
  buildSessionSummary,
  deriveSignals,
  buildBaseline,
  bucketEventName,
  countMeaningfulSessions,
} from ${JSON.stringify(path.join(root, "src/analytics/sessionAggregate.ts"))};
export { formatDigestNarrative } from ${JSON.stringify(path.join(root, "src/analytics/digest.ts"))};
export { normalizeObservationType } from ${JSON.stringify(path.join(root, "src/analytics/observations.ts"))};
`,
);

await build({
  entryPoints: [digestEntry],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  write: true,
  logLevel: "silent",
});

const full = await import(pathToFileURL(outfile).href);
const assert = (c, m) => {
  if (!c) throw new Error(m);
};

const ev = (name, o = {}) => ({
  eventName: name,
  pagePath: o.pagePath || "/",
  createdAt: o.createdAt || 1,
  metadata: o.metadata ?? null,
});

assert(full.bucketEventName("page_left") === "page_exited", "bucket");
assert(full.bucketEventName("active_time") === "engagement_heartbeat", "active_time");

const deep = full.buildSessionSummary("s1", [
  ev("project_opened", { metadata: { projectId: "echo" } }),
  ev("project_opened", { metadata: { projectId: "nommi" } }),
  ev("photo_opened", { metadata: { photoId: "p1" } }),
  ev("dream_interaction", { metadata: { dreamId: "water" } }),
]);
assert(deep.photosOpened === 1 && deep.dreamInteractions === 1, "photo/dream");
assert(full.deriveSignals([deep]).some((s) => s.type === "HIGH_INTEREST"), "HIGH_INTEREST");

const bounce = full.buildSessionSummary("b", [
  ev("page_viewed"),
  ev("page_exited", { metadata: { activeMs: 1000 } }),
]);
const baseline = full.buildBaseline([bounce, bounce, bounce, bounce, bounce]);
assert(
  full.deriveSignals([bounce], baseline).some((s) => s.type === "LOW_ENGAGEMENT"),
  "LOW_ENGAGEMENT",
);

const resumes = [
  full.buildSessionSummary("a", [ev("resume_opened", { pagePath: "/resume" })]),
  full.buildSessionSummary("b", [ev("resume_opened", { pagePath: "/resume" })]),
];
const sug = full
  .deriveSignals(resumes, full.buildBaseline(resumes))
  .find((s) => s.type === "SITE_SUGGESTION");
assert(sug && /Suggestion only/i.test(sug.observation), "SITE_SUGGESTION");

const answers = full.shapeDigestAnswers({
  summaries: [
    full.buildSessionSummary("a", [
      ev("page_viewed", { pagePath: "/work/echo" }),
      ev("ask_shirley_question"),
      ev("engagement_heartbeat", { metadata: { activeMs: 90000 } }),
    ]),
    bounce,
  ],
  topPages: [{ path: "/work/echo", views: 3 }],
});
for (const k of [
  "interest",
  "ignore",
  "paths",
  "resumeContact",
  "questions",
  "abandoned",
  "baseline",
]) {
  assert(typeof answers[k] === "string" && answers[k].length > 0, `answer:${k}`);
}

const narrative = full.formatDigestNarrative({
  windowStart: 0,
  windowEnd: 86400000,
  sessionCount: 1,
  meaningfulSessionCount: 1,
  totals: {
    pageViews: 1,
    chatOpens: 0,
    chatMessages: 0,
    humanSessions: 1,
    humanViews: 1,
  },
  topPages: [{ path: "/work/echo", views: 1 }],
  topSources: [],
  signals: full.deriveSignals([deep]),
  answers,
  baseline: full.buildBaseline([deep]),
  smallSample: true,
});
assert(/Interest:/.test(narrative), "narrative interest");
assert(/must not autonomously rewrite/i.test(narrative), "no rewrite");
assert(full.normalizeObservationType("QUICK_ABANDON") === "LOW_ENGAGEMENT", "normalize");
assert(full.countMeaningfulSessions([deep, bounce]) === 1, "meaningful");

console.log("digest-smoke ok");
