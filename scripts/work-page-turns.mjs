#!/usr/bin/env node
/**
 * Takes the pictures the Work page shows while a page is turning.
 * Run it after changing anything on those pages (src/work/folder):
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4173
 *   node scripts/work-page-turns.mjs [http://127.0.0.1:4173]
 *
 * Set CHROMIUM_PATH to use a browser that is already installed.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public/media/work-folder");
const base = process.argv[2] ?? "http://127.0.0.1:4173";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({
  viewport: { width: 1440, height: 940 },
  deviceScaleFactor: 1.5,
});
await page.route("**/api/**", (route) => route.fulfill({ json: {} }));
await page.goto(`${base}/work`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1000);

// Only the page itself, on nothing
await page.addStyleTag({
  content: `
    html, body, #root *:has(.wf-track), .work-folder { background: none !important; }
    .work-folder::before, .site-header, .site-footer, .ask-launch, .wf-desk, .wf-closed, .wf-light,
    .wf-lanyard, .wf-stage > .wf-badge, .wf-buttons, .wf-rings, .wf-stack, .wf-tabs, .wf-turn,
    .wf-cast, .wf-cover--back, .wf-board { display: none !important; }
    .wf-world { transform: none !important; }
    /* The page moves the stage aside for the menu; the pictures need it dead center. */
    .wf-stage { transform: translate(-50%, -50%) !important; }
    .wf-half { visibility: hidden !important; }
    .wf-half.picture { visibility: visible !important; }
    .with-board .wf-board--left { display: block !important; visibility: visible !important; z-index: 0 !important; }
  `,
});

const jobs = await page.locator("[data-left]").count();
async function take(name, selector, x, unit) {
  await page.evaluate(
    ([selector, unit, jobs]) => {
      const track = document.querySelector(".wf-track");
      window.scrollTo(0, (unit / (jobs + 1.35)) * (track.offsetHeight - window.innerHeight));
      for (const node of document.querySelectorAll(".wf-half"))
        node.classList.toggle("picture", node.matches(selector));
      // The first left page is the inside of the cover, so it brings the folder with it.
      document
        .querySelector(".wf-world")
        .classList.toggle("with-board", selector === '[data-left="0"]');
    },
    [selector, unit, jobs],
  );
  await page.waitForTimeout(1800); // papers settle
  const png = await page.screenshot({
    omitBackground: true,
    clip: { x, y: 60, width: 720, height: 880 },
  });
  const webp = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), {
      width: image.width,
      height: image.height,
    });
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas.toDataURL("image/webp", 0.84).split(",")[1];
  }, png.toString("base64"));
  const file = path.join(out, `${name}.webp`);
  fs.writeFileSync(file, Buffer.from(webp, "base64"));
  console.log(path.relative(root, file), `${Math.round(fs.statSync(file).size / 1024)} KB`);
}

await take("turn-right-cover", '[data-right="cover"]', 720, 1);
for (let index = 0; index < jobs; index++) {
  if (index < jobs - 1)
    await take(`turn-right-${index}`, `[data-right="${index}"]`, 720, 1.8 + index);
  await take(`turn-left-${index}`, `[data-left="${index}"]`, 0, 1.8 + index);
}
await browser.close();
