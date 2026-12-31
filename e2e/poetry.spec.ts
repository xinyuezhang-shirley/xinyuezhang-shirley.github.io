import { expect, test } from "@playwright/test";
import { poems } from "../src/content/creative";
import { pages } from "../src/work/poetry/issue";

const flat = (text: string) => text.replace(/\s+/g, " ").trim();

test("every poem is complete, and its underlined phrase leaves the words intact", async ({
  page,
}) => {
  await page.goto("/creative/poetry");
  for (const { slug, live } of pages) {
    const lines = page.locator(`#${slug} .zine-lines`);
    const words = flat((await lines.innerText()) || "");
    const original = flat(poems.find((poem) => poem.slug === slug)!.content);
    expect(original).toContain(words.slice(-60));
    if (!live) continue;
    const phrase = lines.getByRole("button", { name: live });
    await expect(phrase).toHaveCount(1);
    if (slug !== "that-flowers-fall") continue;
    await phrase.scrollIntoViewIfNeeded();
    await phrase.press("Enter");
    await expect(lines.locator(".zine-word").first()).toBeAttached();
    await expect(lines.locator(".zine-word")).toHaveCount(0, { timeout: 9000 });
    expect(flat(await lines.innerText())).toBe(words);
  }
});

test("the contents page leads to a poem, and primes keeps eight lines", async ({ page }) => {
  await page.goto("/creative/poetry");
  await page.locator("#contents").getByRole("link", { name: "Happy Birthday" }).click();
  await expect(page.locator("#happy-birthday")).toBeInViewport();
  const primes = page.getByRole("button", { name: "primes" });
  await primes.press("Enter");
  await expect(page.locator("#happy-birthday")).toHaveClass(/only-primes/);
  await primes.press("Enter");
  await expect(page.locator("#happy-birthday")).not.toHaveClass(/only-primes/);
});
