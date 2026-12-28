import { expect, test, type Page } from "@playwright/test";

async function attachConsoleGuard(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Local preview hits the production Worker; CORS/session noise is expected.
      if (
        /favicon|Download the React DevTools|Failed to load resource|CORS policy|Access-Control-Allow-Origin|api\/auth\/session|net::ERR_/i.test(
          text,
        )
      ) {
        return;
      }
      errors.push(text);
    }
  });
  page.on("pageerror", (err) => {
    const text = String(err);
    if (/CORS|Failed to fetch/i.test(text)) return;
    errors.push(text);
  });
  return errors;
}

async function stubSessionApi(page: Page) {
  await page.route("**/api/auth/session", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ownerMode: false, role: "public", userId: null }),
    });
  });
}

async function mockThoughtsApis(page: Page) {
  await page.route("**/api/thoughts/public**", async (route) => {
    const url = new URL(route.request().url());
    const filter = url.searchParams.get("filter") || "all";
    const shirley = {
      id: "th_shirley_1",
      text: "A Shirley scrap on the desk for testing.",
      title: null,
      type: "fragment",
      visibility: "passing",
      created_at: Date.now(),
      author_kind: "shirley",
      display_name: null,
    };
    const visitor = {
      id: "vth_1",
      text: "A visitor paper left in the foyer for testing.",
      title: null,
      type: "visitor",
      visibility: "public",
      created_at: Date.now(),
      author_kind: "visitor",
      display_name: "Ada",
    };
    let items = [shirley, visitor];
    if (filter === "shirley") items = [shirley];
    if (filter === "visitors") items = [visitor];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items }),
    });
  });

  await page.route("**/api/thoughts/visitor", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, id: "vth_new", status: "pending" }),
      });
      return;
    }
    await route.fallback();
  });

  await page.route("**/api/thoughts/encounter", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.route("**/api/auth/session", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ownerMode: false, role: "public", userId: null }),
    });
  });
}

test.describe("site smoke", () => {
  test("homepage loads and primary nav works", async ({ page }) => {
    const errors = await attachConsoleGuard(page);
    await stubSessionApi(page);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Shirley Zhang" })).toBeVisible();
    await page.getByRole("link", { name: "Experiences", exact: true }).click();
    await expect(page).toHaveURL(/\/work/);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("home mirrors and index follow the chosen side", async ({ page }) => {
    const errors = await attachConsoleGuard(page);
    await stubSessionApi(page);
    await page.goto("/");
    const mirrors = page.locator(".home-mirrors");
    await expect(mirrors.getByRole("link", { name: /^Nommi/ })).toBeVisible();

    await page.getByRole("button", { name: "Daydreamer" }).click();
    await expect(page.getByRole("button", { name: "a poem" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(mirrors.getByRole("link", { name: /^Nommi/ })).toHaveCount(0);

    await page.getByRole("button", { name: "a research pipeline" }).click();
    await expect(page.locator(".home-rooms").getByRole("link", { name: /^Differ/ })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await mirrors.getByRole("link", { name: /^Differ/ }).click();
    await expect(page).toHaveURL(/\/research\/differ/);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("looking into a home mirror opens it over the portrait", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "hover preview is pointer-only");
    await stubSessionApi(page);
    await page.goto("/");
    await page.locator(".home-mirrors").getByRole("link", { name: /^Echo/ }).hover();
    await expect(page.getByTestId("home-look")).toContainText("Paste in your words");
    await page.getByRole("button", { name: "Engineer" }).hover();
    await expect(page.getByTestId("home-look")).toHaveCount(0);
  });

  test("open a project room and navigate back", async ({ page }) => {
    const errors = await attachConsoleGuard(page);
    await stubSessionApi(page);
    await page.goto("/work/nommi");
    await expect(page.locator("body")).toContainText(/Nommi|nommi/i);
    await page.getByRole("link", { name: "Thoughts", exact: true }).click();
    await expect(page).toHaveURL(/\/thoughts/);
    expect(errors, errors.join("\n")).toEqual([]);
  });
});

test.describe("Thoughts mobile + visitor foyer", () => {
  test("mobile desk: filters, papers, open/close, leave thought, no overflow", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "mobile viewport regression");
    const errors = await attachConsoleGuard(page);
    await mockThoughtsApis(page);

    await page.goto("/thoughts/passing");
    await expect(page.getByTestId("thoughts-desk")).toBeVisible();
    await expect(page.getByTestId("visitor-thought-form")).toBeVisible();

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);

    await page.getByRole("tab", { name: "Visitors" }).click();
    await expect(page.locator(".thought-scrap--visitor")).toBeVisible();
    await page.getByRole("tab", { name: "Shirley" }).click();
    await expect(page.locator("body")).toContainText(/Shirley scrap/i);
    await page.getByRole("tab", { name: "All" }).click();

    await page.locator(".thought-scrap").first().click();
    await expect(page.locator(".thought-reader")).toBeVisible();
    await page.getByRole("button", { name: "Set aside" }).click();
    await expect(page.locator(".thought-reader")).toHaveCount(0);

    await page.getByLabel("Visitor thought").fill("Leaving a tested visitor thought here.");
    await page.getByLabel("Optional display name").fill("Tester");
    await page.getByRole("button", { name: "Leave thought" }).click();
    await expect(page.getByRole("status")).toContainText(/review|thank/i);

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("desktop Thoughts foyer + passing loads", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop only");
    await mockThoughtsApis(page);
    await page.goto("/thoughts");
    await expect(page.locator("body")).toContainText(/Two kinds of keeping|Temporary|Longer/i);
    await page.goto("/thoughts/passing");
    await expect(page.getByTestId("visitor-thought-form")).toBeVisible();
  });
});

test.describe("Ask Shirley surfaces", () => {
  test("full /ask page recovers after mocked prep then success", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop only");
    const errors = await attachConsoleGuard(page);
    let calls = 0;
    await page.route("**/api/ask-shirley", async (route) => {
      calls += 1;
      if (calls === 1) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "prep failed", code: "prep" }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          answer: "hey — recovered after prep flake.",
          messages: ["hey — recovered after prep flake."],
          grounding: "unknown",
          relatedTopics: [],
          ownerMode: false,
          requestId: "req_test",
        }),
      });
    });
    await page.route("**/api/auth/session", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ownerMode: false, role: "public" }),
      });
    });

    await page.goto("/ask");
    const composer = page.getByRole("textbox").or(page.locator("textarea")).first();
    await expect(composer).toBeVisible({ timeout: 15_000 });
    await composer.fill("hey there");
    await composer.press("Enter");
    await expect(page.locator("body")).toContainText(/recovered after prep flake/i, {
      timeout: 15_000,
    });
    expect(calls).toBeGreaterThanOrEqual(2);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("floating popup opens and receives mocked reply", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop only");
    const errors = await attachConsoleGuard(page);
    await page.route("**/api/ask-shirley", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          answer: "popup mocked reply",
          messages: ["popup mocked reply"],
          grounding: "unknown",
          relatedTopics: [],
          ownerMode: false,
        }),
      });
    });
    await page.route("**/api/auth/session", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ownerMode: false, role: "public" }),
      });
    });

    await page.goto("/about");
    await page.getByRole("button", { name: /Ask Shirley/i }).click();
    const composer = page.locator(".ask-popup-root textarea, .ask-popup-root input").first();
    await expect(composer).toBeVisible({ timeout: 10_000 });
    await composer.fill("hi from popup");
    await composer.press("Enter");
    await expect(page.locator(".ask-popup-root")).toContainText(/popup mocked reply/i, {
      timeout: 15_000,
    });
    expect(errors, errors.join("\n")).toEqual([]);
  });
});
