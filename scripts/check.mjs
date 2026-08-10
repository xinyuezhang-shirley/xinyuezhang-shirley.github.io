#!/usr/bin/env node
/**
 * Canonical repository health check — verification only (no mutating fixers).
 * Usage: npm run check
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skipE2E = process.env.CHECK_SKIP_E2E === "1";

const steps = [
  ["format:check", ["npm", ["run", "format:check"]]],
  ["lint", ["npm", ["run", "lint"]]],
  ["typecheck", ["npm", ["run", "typecheck"]]],
  ["test:ask-shirley", ["npm", ["run", "test:ask-shirley"]]],
  ["ask-shirley:eval", ["npm", ["run", "ask-shirley:eval"]]],
  ["test:visitor-thoughts", ["npm", ["run", "test:visitor-thoughts"]]],
  ["test:digest-smoke", ["npm", ["run", "test:digest-smoke"]]],
  ["test:worker", ["npm", ["run", "test:worker"]]],
  ["build", ["npm", ["run", "build"]]],
];

if (!skipE2E) {
  steps.push(["test:e2e", ["npm", ["run", "test:e2e"]]]);
}

function run(label, cmd, args) {
  console.log(`\n=== ${label} ===`);
  const res = spawnSync(cmd, args, { cwd: root, stdio: "inherit", env: process.env });
  if (res.status !== 0) {
    console.error(`\ncheck failed at: ${label}`);
    process.exit(res.status ?? 1);
  }
}

// Ensure worker deps exist for test:worker
const workerModules = path.join(root, "workers/portfolio-view-counter/node_modules");
if (!fs.existsSync(workerModules)) {
  console.log("\n=== worker npm ci (missing node_modules) ===");
  const res = spawnSync("npm", ["ci"], {
    cwd: path.join(root, "workers/portfolio-view-counter"),
    stdio: "inherit",
    env: process.env,
  });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

for (const [label, [cmd, args]] of steps) {
  run(label, cmd, args);
}

console.log("\n✓ npm run check passed");
