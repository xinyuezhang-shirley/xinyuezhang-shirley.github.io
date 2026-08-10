#!/usr/bin/env node
/**
 * Build SPA into dist/ using the Vite entry (index.vite.html), without
 * permanently replacing the GitHub Pages shell at repo-root index.html.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const indexPath = path.join(root, "index.html");
const viteEntry = path.join(root, "index.vite.html");

if (!fs.existsSync(viteEntry)) {
  console.error("missing index.vite.html — cannot build");
  process.exit(1);
}

const previousIndex = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : null;

fs.copyFileSync(viteEntry, indexPath);

const mode = process.argv.includes("--dev") ? "development" : "production";
const args = ["build"];
if (mode === "development") args.push("--mode", "development");

try {
  const res = spawnSync("npx", ["vite", ...args], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
    shell: false,
  });
  if (res.status !== 0) process.exit(res.status ?? 1);

  fs.copyFileSync(path.join(root, "dist/index.html"), path.join(root, "dist/404.html"));
} finally {
  if (previousIndex != null) {
    fs.writeFileSync(indexPath, previousIndex);
  }
}

console.log("✓ dist/ built from index.vite.html");
