#!/usr/bin/env node
/**
 * Lightweight smoke for visitor-thought sanitize/validate without Vitest.
 * Mirrors workers/portfolio-view-counter/src/archive/visitorThoughts.ts rules.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(
  path.join(root, "workers/portfolio-view-counter/src/archive/visitorThoughts.ts"),
  "utf8",
);

assert.match(src, /CONTENT_MIN\s*=\s*20/);
assert.match(src, /CONTENT_MAX\s*=\s*2000/);
assert.match(src, /moderation_status/);
assert.match(src, /author_kind:\s*"visitor"/);
assert.match(src, /createVisitorThought/);
assert.match(src, /moderateVisitorThought/);
assert.match(src, /listPublicDeskItems/);

const spa = fs.readFileSync(path.join(root, "src/pages/Thoughts.tsx"), "utf8");
assert.match(spa, /submitVisitorThought/);
assert.match(spa, /visitor-thought-form/);
assert.match(spa, /DeskAudienceFilter|deskAudience/);
assert.match(spa, /Visitors/);
assert.match(spa, /thought-scrap--visitor/);
assert.match(spa, /visitor-moderation-queue/);

const api = fs.readFileSync(path.join(root, "src/lib/archiveApi.ts"), "utf8");
assert.match(api, /submitVisitorThought/);
assert.match(api, /listOwnerVisitorThoughts/);
assert.match(api, /moderateVisitorThought/);

const e2e = fs.readFileSync(path.join(root, "e2e/smoke.spec.ts"), "utf8");
assert.match(e2e, /Thoughts mobile \+ visitor foyer/);
assert.match(e2e, /Leave thought/);
assert.match(e2e, /prep flake/);

function sanitizeContent(raw) {
  return String(raw)
    .replace(/<[^>]*>/g, "")
    .replace(/\u0000/g, "")
    .trim();
}
function sanitizeDisplayName(raw) {
  if (raw == null) return null;
  const s = String(raw)
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, 40);
  return s || null;
}

assert.equal(sanitizeContent("  <b>hello</b> world  "), "hello world");
assert.equal(sanitizeDisplayName("  Ada  "), "Ada");
assert.equal(sanitizeDisplayName("x".repeat(50)).length, 40);

console.log("PASS visitor-thoughts smoke (sanitize + wiring)");
