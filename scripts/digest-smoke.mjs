#!/usr/bin/env node
/**
 * Lightweight smoke for analytics digest / observation wiring (no Vitest).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const agg = fs.readFileSync(
  path.join(root, "workers/portfolio-view-counter/src/analytics/sessionAggregate.ts"),
  "utf8",
);
const digest = fs.readFileSync(
  path.join(root, "workers/portfolio-view-counter/src/analytics/digest.ts"),
  "utf8",
);
const obs = fs.readFileSync(
  path.join(root, "workers/portfolio-view-counter/src/analytics/observations.ts"),
  "utf8",
);
const spa = fs.readFileSync(path.join(root, "src/lib/analytics.ts"), "utf8");
const insights = fs.readFileSync(path.join(root, "src/pages/Insights.tsx"), "utf8");

for (const type of [
  "HIGH_INTEREST",
  "LOW_ENGAGEMENT",
  "COMMON_QUESTION",
  "CONTENT_GAP",
  "NAVIGATION_PATTERN",
  "FAILED_INTERACTION",
  "SITE_SUGGESTION",
]) {
  assert.match(agg, new RegExp(type));
}

assert.match(agg, /shapeDigestAnswers/);
assert.match(agg, /do not auto-rewrite production content/);
assert.match(digest, /formatDigestNarrative/);
assert.match(digest, /must not autonomously rewrite/);
assert.match(obs, /normalizeObservationType/);
assert.match(spa, /visitor_thought_submitted/);
assert.match(spa, /photo_opened/);
assert.match(spa, /dream_interaction/);
assert.match(spa, /resume_opened/);
assert.match(insights, /digest_mode/);
assert.match(insights, /observations/);

console.log("PASS digest / observations wiring smoke");
