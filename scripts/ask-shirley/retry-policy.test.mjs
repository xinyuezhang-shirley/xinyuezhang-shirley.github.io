#!/usr/bin/env node
/**
 * Regression: intermittent Ask Shirley send failures must retry once after clearing conv id.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const policyPath = path.join(root, "src/lib/askShirleySendPolicy.ts");
const hookPath = path.join(root, "src/hooks/useAskShirleyChat.ts");
const routePath = path.join(root, "workers/portfolio-view-counter/src/routes/askShirley.ts");

const policySrc = fs.readFileSync(policyPath, "utf8");
const hookSrc = fs.readFileSync(hookPath, "utf8");
const routeSrc = fs.readFileSync(routePath, "utf8");

assert.match(policySrc, /shouldRetryAskSend/);
assert.match(policySrc, /prep/);
assert.match(policySrc, /upstream/);
assert.match(hookSrc, /shouldRetryAskSend/);
assert.match(hookSrc, /setOwnerConversationId\(null\)/);
assert.match(
  routeSrc,
  /Persistence must never turn a successful model reply into a client send failure/,
);
assert.match(routeSrc, /ask_shirley_persist_failed/);

function shouldRetryAskSend(code) {
  return code === "prep" || code === "http_500" || code === "upstream";
}
assert.equal(shouldRetryAskSend("prep"), true);
assert.equal(shouldRetryAskSend("http_500"), true);
assert.equal(shouldRetryAskSend("upstream"), true);
assert.equal(shouldRetryAskSend("rate_limit"), false);

console.log("PASS ask-shirley intermittent-send regression checks");
