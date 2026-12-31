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
    await expect(page.getByRole("link", { name: "Xinyue (Shirley) Zhang" })).toBeVisible();
    await page.getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/\/work/);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("retired NU Solar page sends old links to Work", async ({ page }) => {
    await stubSessionApi(page);
    await page.goto("/work/systems-signals");
    await expect(page).toHaveURL(/\/work$/);
    await expect(page.getByRole("heading", { name: "Work", exact: true })).toBeVisible();
    await expect(page.getByText(/NU Solar/)).toHaveCount(0);
  });

  test("projects page lists research, and old addresses still arrive", async ({ page }) => {
    await stubSessionApi(page);
    await page.goto("/resume");
    await expect(page).toHaveURL(/\/work$/);
    await page.goto("/research");
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Research", exact: true })).toBeVisible();
    await expect(page.locator('main a[href^="/projects/"]')).toHaveCount(8);
    for (const [from, to] of [
      ["/work/muselab", "/projects/muselab"],
      ["/research/poem-to-song", "/projects/poem-to-song"],
    ]) {
      await page.goto(from);
      await expect(page).toHaveURL(new RegExp(`${to}$`));
      await expect(page.getByRole("link", { name: "← Projects" })).toBeVisible();
    }
  });

  test("turning pages are pictured exactly where they come to rest", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "wide screens flip pages");
    await stubSessionApi(page);
    await page.goto("/work");
    // A picture taken a few pixels off makes the page jump onto the rings when it lands.
    const edges = await page.evaluate(async () => {
      const edge = async (name: string, side: "first" | "last") => {
        const image = new Image();
        image.src = `/media/work-folder/${name}.webp`;
        await image.decode();
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [720, 880];
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0, 720, 880);
        const row = [...context.getImageData(0, 400, 720, 1).data].filter((_, i) => i % 4 === 3);
        const solid = (alpha: number) => alpha > 200;
        return side === "first" ? row.findIndex(solid) : row.findLastIndex(solid) + 1;
      };
      const page = (selector: string) =>
        document.querySelector<HTMLElement>(`${selector} .wf-page`)!;
      const left = page("[data-left]");
      return {
        right: await Promise.all([1, 2, 3].map((job) => edge(`turn-right-${job}`, "first"))),
        left: await Promise.all([1, 2, 3, 4].map((job) => edge(`turn-left-${job}`, "last"))),
        restRight: page("[data-right='1']").offsetLeft - 720,
        restLeft: left.offsetLeft + left.offsetWidth,
      };
    });
    for (const x of edges.right) expect(Math.abs(x - edges.restRight)).toBeLessThanOrEqual(2);
    for (const x of edges.left) expect(Math.abs(x - edges.restLeft)).toBeLessThanOrEqual(2);
  });

  test("work folder opens, flips to a job and comes back to it", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "wide screens flip pages");
    const errors = await attachConsoleGuard(page);
    await stubSessionApi(page);
    await page.goto("/work");
    await page.getByRole("button", { name: "Open the folder" }).click();
    await expect(page.getByText("Ironclad, Software Engineer II, 1 of 5")).toBeAttached();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByText("Ironclad, Software Engineering Intern, 2 of 5")).toBeAttached();
    await page.getByRole("button", { name: "VortexNet", exact: true }).click();
    const query = page.getByRole("textbox", { name: "SQL query" });
    const answer = page.locator(".wf-answer");
    await expect(answer).toContainText("1 of 5 rows");
    for (const [sql, reply] of [
      ["select * from work where started > '2025-05'", "3 of 5 rows"],
      ["select count(*) from work where title like '%intern'", "count(*) is 4."],
      ["select * from work where started is null or company in ('Tesla', 'PwC')", "3 of 5 rows"],
      ["select company from work order by ended desc limit 2;", "2 of 5 rows"],
      ["select * from jobs", "The table is called work."],
      ["select * from work where company = Tesla", "Put the value in single quotes"],
    ]) {
      await query.fill(sql);
      await expect(answer).toContainText(reply);
    }
    await page.getByRole("button", { name: "PwC", exact: true }).click();
    await page.getByRole("button", { name: "What was rebuilt?" }).click();
    await expect(page.locator(".wf-card")).toContainText("Refactored storage");
    await page.getByRole("link", { name: "See the PwC project" }).click();
    await expect(page).toHaveURL(/\/work\/pwc$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.goBack();
    await expect(page.getByText("PwC, Software Engineering Intern, 4 of 5")).toBeAttached();
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("the lanyard is one strap from the top of a tall window", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop only");
    await stubSessionApi(page);
    await page.setViewportSize({ width: 951, height: 728 });
    await page.goto("/work");
    const strap = page.locator(".wf-lanyard > path").last();
    await expect(strap).toHaveAttribute("d", /^M\S+ \S+Q\S+ \S+ \S+ [^LQ]+Q[^LQ]+$/);
    expect(await strap.evaluate((node) => node.getBoundingClientRect().top)).toBeLessThanOrEqual(0);
  });

  test("the mobile badge swings and jobs turn on a centered horizontal spine", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "phones only");
    await stubSessionApi(page);
    await page.goto("/work");
    await expect(page.locator(".wf-company")).toHaveText([
      "Ironclad",
      "Ironclad",
      "VortexNet",
      "PwC",
      "Tesla",
    ]);
    await expect(page.locator(".wf-phone .wf-tab")).toHaveCount(0);
    const badge = page.locator(".wf-badge");
    const position = await badge.boundingBox();
    await page.mouse.move(position!.x + position!.width / 2, position!.y + position!.height / 2);
    await page.mouse.down();
    await page.mouse.move(position!.x + position!.width, position!.y + position!.height / 2);
    await expect.poll(async () => (await badge.boundingBox())!.x).toBeGreaterThan(position!.x + 18);
    await page.mouse.up();
    const book = page.locator(".wf-binder");
    await book.evaluate((node) => node.scrollIntoView({ behavior: "instant", block: "center" }));
    const [top, bottom] = await page.locator("#job-ironclad .wf-sheet").evaluateAll((sheets) =>
      sheets.map((sheet) => {
        const rect = sheet.getBoundingClientRect();
        return { width: rect.width, offset: rect.left - (innerWidth - rect.right) };
      }),
    );
    expect(Math.abs(top.offset)).toBeLessThan(2);
    expect(top.width).toBe(bottom.width);
    await page.evaluate(() => window.scrollBy({ top: innerHeight, behavior: "instant" }));
    await expect(page.locator("#job-ironclad-intern .wf-company")).toBeVisible();
    await page.goto("/work#pwc");
    await page.getByRole("button", { name: "How did it answer?" }).click();
    await expect(page.locator(".wf-card")).toContainText("supervisor, retrieval");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });

  test("short phones keep the rings fixed and the job title in view", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "phones only");
    await stubSessionApi(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/work#ironclad-intern");
    await page.evaluate(() => document.fonts.ready);
    const heading = page.locator("#job-ironclad-intern .wf-company");
    const rings = page.locator(".wf-bind");
    await expect(heading).toBeInViewport({ ratio: 0.99 });
    const spine = (await rings.boundingBox())!.y;
    await page.evaluate(() => window.scrollBy({ top: 190, behavior: "instant" }));
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await expect(heading).toBeInViewport({ ratio: 0.99 });
    expect((await rings.boundingBox())!.y).toBeCloseTo(spine, 0);
    const book = page.locator(".wf-binder");
    const original = await book.boundingBox();
    const titleTop = (await heading.boundingBox())!.y;
    for (const [delta, job] of [
      [320, "vortexnet"],
      [-150, "ironclad-intern"],
    ] as const) {
      await page.evaluate((top) => window.scrollBy({ top, behavior: "instant" }), delta);
      const spread = page.locator(`#job-${job}`);
      await expect(spread.locator(".wf-company")).toBeVisible();
      await expect(page.locator(".wf-sheet:visible")).toHaveCount(2);
      await expect(spread.locator(".wf-sheet--words")).toHaveCSS("transform", "none");
      await expect(spread.locator(".wf-sheet--things")).toHaveCSS("transform", "none");
      expect((await spread.locator(".wf-company").boundingBox())!.y).toBeCloseTo(titleTop, 0);
      expect((await rings.boundingBox())!.y).toBeCloseTo(spine, 0);
      expect(await book.boundingBox()).toEqual(original);
    }
  });

  test("The Familiar keeps the walk in place while inspecting originals", async ({ page }) => {
    await stubSessionApi(page);
    await page.goto("/creative/art");
    await expect(page.locator(".familiar-print")).toHaveCount(26);
    await page.getByRole("button", { name: "Walk forward" }).click();
    const print = page.getByRole("button", { name: "Open Two Hundred Fifty" });
    await expect(print).toBeInViewport({ ratio: 0.99 });
    const position = await page.evaluate(() => scrollY);
    expect(position).toBeGreaterThan(0);
    await print.click();
    const viewer = page.getByRole("dialog");
    await expect(viewer).toHaveAccessibleName("Two Hundred Fifty");
    await expect(viewer.locator('img[src="/art/two-hundred-fifty.png"]')).toBeVisible();
    await viewer.getByRole("button", { name: "Zoom in" }).click();
    await expect(viewer.locator(".familiar-field")).toHaveAttribute("data-zoomed", "true");
    await page.keyboard.press("0");
    await page.keyboard.press("ArrowRight");
    await expect(viewer).toHaveAccessibleName("Li Qi");
    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(position);
    await page.getByRole("button", { name: "Index", exact: true }).click();
    await expect(page.locator(".familiar-entry")).toHaveCount(7);
    await page.getByRole("button", { name: "Walk through the room" }).click();
    await expect(page.getByRole("button", { name: "Open Surrender" })).toBeInViewport();
  });

  test("The Familiar frames each portrait at a walkable stop", async ({ page }) => {
    test.setTimeout(60000);
    await stubSessionApi(page);
    await page.goto("/creative/art?room=familiar");
    const tour = page.locator(".familiar-tour");
    const prints = tour.locator(".familiar-print");
    await expect(prints).toHaveCount(26);
    for (let index = 0; index < 7; index++) {
      await tour.evaluate((element, stop) => {
        const view = element.querySelector(".familiar-view")!;
        const stride = (element.clientHeight - view.clientHeight) / 25;
        window.scrollTo({
          top: element.getBoundingClientRect().top + scrollY + stop * stride,
          behavior: "instant",
        });
      }, index);
      const print = prints.nth(index);
      await expect
        .poll(
          () =>
            print.evaluate((element, stop) => {
              const rect = element.getBoundingClientRect();
              const center = rect.left + rect.width / 2;
              return (
                rect.height >= innerHeight * (stop === 0 ? 0.44 : 0.5) &&
                rect.top > 0 &&
                rect.bottom < innerHeight * 0.85 &&
                rect.left > 0 &&
                rect.right < innerWidth &&
                (stop === 0 || Math.abs(center - innerWidth / 2) < 2) &&
                document.elementFromPoint(center, rect.top + rect.height / 2) === element
              );
            }, index),
          { timeout: 10000, message: "Framing portrait " + (index + 1) },
        )
        .toBe(true);
      await expect(print).toHaveAccessibleName(
        "Open " + (await tour.locator(".familiar-caption span").innerText()),
      );
    }
  });

  test("The Familiar offers all seven works without camera motion", async ({ page }) => {
    await stubSessionApi(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/creative/art?room=familiar");
    await expect(page.locator(".familiar-entry")).toHaveCount(7);
    await expect(page.locator(".familiar canvas")).toHaveCount(0);
    await page.locator(".familiar-entry").last().press("Enter");
    await expect(page.getByRole("dialog")).toHaveAccessibleName("Commission 4");
    await page.getByRole("button", { name: "Step back" }).click();
    await expect(page.locator(".familiar-entry").last()).toBeFocused();
  });

  test("exhibition index includes art published from the studio", async ({ page }) => {
    await stubSessionApi(page);
    await page.route("**/api/content/artworks", (route) =>
      route.fulfill({
        json: {
          items: [
            {
              slug: "studio-test",
              title: "Studio test",
              image_url: "https://example.org/art.webp",
            },
          ],
        },
      }),
    );
    await page.route("https://example.org/art.webp", (route) =>
      route.fulfill({ path: "public/favicon.png" }),
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/creative/art");
    await page.getByRole("button", { name: "Open Studio test" }).click();
    await expect(page.getByRole("dialog")).toHaveAccessibleName("Studio test");
  });

  test("exhibition index reaches every room and its originals without motion", async ({ page }) => {
    await stubSessionApi(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/creative/art?room=fascination");
    const names = new Set<string>();
    for (const [room, count] of [
      ["Fascination", 8],
      ["Self", 7],
      ["Divine", 4],
      ["Familiar", 7],
    ] as const) {
      await page.getByRole("button", { name: new RegExp("The " + room + "$") }).click();
      const entries = page.locator(".familiar-entry");
      await expect(entries).toHaveCount(count);
      for (const name of await entries.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label")!),
      ))
        names.add(name);
      await entries.last().click();
      const viewer = page.getByRole("dialog");
      await expect(viewer).toHaveAccessibleName(
        (await entries.last().getAttribute("aria-label"))!.slice(5),
      );
      await expect
        .poll(() =>
          viewer
            .locator('img[src^="/art/"]')
            .evaluate((node) => (node as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
      await page.keyboard.press("Escape");
    }
    expect(names.size).toBe(26);
  });

  test("exhibition skips intervening turns on a long scroll", async ({ page }) => {
    await stubSessionApi(page);
    await page.goto("/creative/art?room=familiar");
    await expect(page.getByRole("button", { name: "Open Surrender" })).toBeInViewport();
    const caption = page.locator(".familiar-caption span");
    const visited = await caption.evaluateHandle((element) => {
      const names: string[] = [];
      new MutationObserver(() => names.push(element.textContent!)).observe(element, {
        characterData: true,
        subtree: true,
        childList: true,
      });
      return names;
    });
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
    );
    await expect(caption).toHaveText("Zion, Again");
    await expect(page.locator(".familiar-dissolve")).toHaveCount(0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(caption).toHaveText("Surrender");
    await expect(page.locator(".familiar-dissolve")).toHaveCount(0);
    expect(await visited.jsonValue()).toEqual(["Zion, Again", "Surrender"]);
  });

  test("exhibition walks between rooms and ends at Zion, Again", async ({ page }) => {
    test.setTimeout(60000);
    await stubSessionApi(page);
    await page.goto("/creative/art?room=divine");
    const caption = page.locator(".familiar-caption span");
    await expect(caption).toHaveText("Fear Me");
    await expect(page.getByRole("button", { name: "Open Fear Me" })).toBeInViewport();
    await page.getByRole("button", { name: "Walk back" }).click();
    await expect(caption).toHaveText("Hold Me. Haunt Me.");
    await page.getByRole("button", { name: "The Divine", exact: true }).click();
    await expect(caption).toHaveText("Fear Me");
    for (const title of ["A Journey Towards Death", "Zion — Introduction", "Zion, Again"]) {
      await page.getByRole("button", { name: "Walk forward" }).click();
      await expect(caption).toHaveText(title, { timeout: 10000 });
      await expect(page.getByRole("button", { name: "Open " + title })).toBeInViewport({
        ratio: 0.99,
        timeout: 10000,
      });
    }
    await page.getByRole("button", { name: "Open Zion, Again" }).click();
    await expect(page.getByRole("dialog")).toHaveAccessibleName("Zion, Again");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "All rooms", exact: true }).click();
    await expect(page.locator(".familiar-rooms button")).toHaveCount(4);
  });

  test("a picture in the art hall opens with its words and steps back", async ({ page }) => {
    const errors = await attachConsoleGuard(page);
    await stubSessionApi(page);
    await page.goto("/creative/art?view=archive");
    const hall = page.locator(".art-hall__walk");
    await hall.locator("[data-piece='0']").press("Enter");
    const label = page.locator(".art-hall__label");
    await expect(label).toHaveClass(/is-shown/, { timeout: 15_000 });
    await expect(label).toContainText("Surrender");
    await expect(label).toContainText("Digital Art, August 2024");
    await page.keyboard.press("ArrowRight");
    await expect(label).toContainText("Two Hundred Fifty");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Step back" })).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("a photo turns over to its back and goes back in the field", async ({ page }) => {
    const errors = await attachConsoleGuard(page);
    await stubSessionApi(page);
    await page.goto("/creative/photography");
    await page.locator("[data-photo='51']").press("Enter");
    const print = page.locator(".photo-print");
    await expect(print).toContainText("Stanford, 10/13");
    await expect(print).toContainText("Canon EOS R50");
    // It turns over by itself once it has arrived
    await expect(print).toHaveAccessibleName("Turn to the photo", { timeout: 15_000 });
    await page.keyboard.press("Enter");
    await expect(print).toHaveAccessibleName("Turn over");
    await page.keyboard.press("Escape");
    await expect(print).toHaveCount(0, { timeout: 15_000 });
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("home navigation aligns and the map opens its project", async ({ page }) => {
    await stubSessionApi(page);
    await page.goto("/");
    const links = page.locator(".aftercurrent header nav a");
    await expect(links).toHaveText(["Work", "Projects", "Creative", "Thoughts", "About"]);
    await page.evaluate(() => document.fonts.ready);
    const rows = await links.evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect().top),
    );
    expect(Math.max(...rows) - Math.min(...rows)).toBeLessThan(1);
    await expect(links.last()).toHaveCSS("font-family", /VT323/);
    await expect(page.locator("#captions a text").nth(1)).toHaveCSS("font-family", /VT323/);
    await expect(page.locator("#names text")).toHaveCount(5);
    await page.getByRole("link", { name: "Echo", exact: true }).click();
    await expect(page).toHaveURL(/\/projects\/echo$/);
  });

  test("header and footer hold the home page positions on every page", async ({ page }) => {
    await stubSessionApi(page);
    const measure = async (path: string) => {
      await page.goto(path);
      await expect(page.locator(".site-header nav a")).toHaveText([
        "Work",
        "Projects",
        "Creative",
        "Thoughts",
        "About",
      ]);
      await page.evaluate(() => document.fonts.ready);
      return page.evaluate(() => {
        const bottom =
          document.querySelector(".site-footer")!.getBoundingClientRect().bottom + window.scrollY;
        const spots = (selector: string, fromBottom: boolean) =>
          [...document.querySelectorAll(selector)].map((node) => {
            const box = node.getBoundingClientRect();
            const y = box.top + window.scrollY;
            return [Math.round(box.left), Math.round(fromBottom ? bottom - y : y)];
          });
        const name = document.querySelector(".site-header > a")!;
        return {
          name: [name.textContent, getComputedStyle(name).font],
          header: spots(".site-header a", false),
          footer: spots(".site-footer h2, .site-footer a", true),
        };
      });
    };
    const home = await measure("/");
    expect(home.footer).toHaveLength(4);
    for (const path of [
      "/work",
      "/projects",
      "/projects/nommi",
      "/creative",
      "/creative/dreams",
      "/creative/art",
      "/creative/photography",
      "/thoughts",
      "/about",
    ])
      expect(await measure(path), path).toEqual(home);
  });

  test("home artwork reaches both screen edges while type grows only a little", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop only");
    await stubSessionApi(page);
    await page.setViewportSize({ width: 1120, height: 900 });
    await page.goto("/");
    const measure = () =>
      page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        return {
          word: Math.round(box("#names text").width),
          left: box("#skyEdge, #print > g").left,
          plate: Math.round(box("#plate").width),
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
    const { word } = await measure();
    await page.setViewportSize({ width: 1920, height: 1000 });
    await expect.poll(async () => (await measure()).plate).toBe(1920);
    const wide = await measure();
    expect(wide.word).toBeGreaterThan(word);
    expect(wide.word).toBeLessThanOrEqual(Math.ceil(word * 1.2));
    expect(wide.left).toBeLessThanOrEqual(1);
    expect(wide.overflow).toBeLessThanOrEqual(0);
  });

  test("open a project room and navigate back", async ({ page }) => {
    const errors = await attachConsoleGuard(page);
    await stubSessionApi(page);
    await page.goto("/projects/nommi");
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
