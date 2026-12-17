import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("recent reading resumes automatically, search anchors take priority and storage denial preserves reading", async ({
  page,
  request,
}) => {
  const auth = (
    await (
      await request.post("/api/login", {
        data: { username: "test-admin", password: "test-only" },
      })
    ).json()
  ).data;
  const headers = {
    Authorization: "Bearer " + auth.token,
    "Idempotency-Key": randomUUID(),
  };
  const slug = "resume-" + randomUUID();
  const made = await request.post("/api/posts", {
    headers,
    data: {
      title: "Resume article",
      slug,
      content: Array.from(
        { length: 45 },
        (_, i) =>
          "## Chapter " + i + "\n\n" + "Long paragraph readable. ".repeat(30),
      ).join("\n\n"),
      published: true,
    },
  });
  expect(made.ok()).toBe(true);
  const id = (await made.json()).data.id;
  try {
    await page.goto("/posts/" + slug);
    await test.step("scrolling the long TOC keeps the reading position", async () => {
      const links = page.locator("aside nav").getByRole("link");
      await expect(links.last()).not.toBeInViewport();
      await links.first().hover();
      const start = await page.evaluate(() => scrollY);
      await page.mouse.wheel(0, 2000);
      await expect(links.last()).toBeInViewport({ ratio: 1 });
      await expect(
        page.getByText("文章目录", { exact: true }),
      ).toBeInViewport();
      expect(await page.evaluate(() => scrollY)).toBe(start);
    });
    await page.locator(".article-content p").nth(12).scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(
              localStorage.getItem("blog-reading-position-v2") ??
                '{"items":[]}',
            ).items[0]?.ratio ?? 0,
        ),
      )
      .toBeGreaterThan(0.1);
    const saved = await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("blog-reading-position-v2")!).items[0],
    );
    expect(saved.id).toBe(id);
    await page.goto("/");
    await page
      .getByRole("link", { name: "Resume article", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("status").filter({ hasText: "已恢复上次阅读位置" }),
    ).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(500);
    // Establish a document entry, rather than a route pushed inside the home document.
    await page.goto("/posts/" + slug);
    await expect(page.locator("#article")).toBeVisible();
    await page.goto("/");
    await page.goBack();
    await expect(page).toHaveURL("/posts/" + slug);
    await expect(page.locator("#article")).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          (
            performance.getEntriesByType(
              "navigation",
            )[0] as PerformanceNavigationTiming
          ).type,
      ),
    ).toBe("back_forward");
    await page.getByRole("link", { name: /，首页$/ }).click();
    await page
      .getByRole("link", { name: "Resume article", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("status").filter({ hasText: "已恢复上次阅读位置" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "从头阅读" }).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await page.locator(".article-content p").nth(18).scrollIntoViewIfNeeded();
    await page.goto("/");
    await page.goto("/posts/" + slug + "?highlight=Long#search-0");
    await expect(
      page.locator(".article-content .search-arrival"),
    ).toBeVisible();
    await expect(page.getByText("已恢复上次阅读位置")).toHaveCount(0);
    expect((await request.get("/reading")).status()).toBe(404);
    await expect(
      page.getByRole("button", { name: "稍后再读", exact: true }),
    ).toHaveCount(0);
    await page.addInitScript(() => {
      Object.defineProperty(Storage.prototype, "setItem", {
        value() {
          throw new DOMException("denied", "QuotaExceededError");
        },
      });
    });
    await page.goto("/posts/" + slug);
    await expect(page.locator(".article-content")).toContainText(
      "Long paragraph readable.",
    );
  } finally {
    await request.delete("/api/posts/" + slug, { headers });
  }
});
test("client-side departure flushes the latest original article position before destination DOM changes", async ({
  page,
  request,
}) => {
  const auth = (
    await (
      await request.post("/api/login", {
        data: { username: "test-admin", password: "test-only" },
      })
    ).json()
  ).data;
  const headers = { Authorization: "Bearer " + auth.token };
  const slug = "depart-" + randomUUID();
  await request.post("/api/posts", {
    headers: { ...headers, "Idempotency-Key": randomUUID() },
    data: {
      title: "Departure article",
      slug,
      content: Array.from(
        { length: 55 },
        (_, i) => "## Chapter " + i + "\n\n" + "Long paragraph. ".repeat(45),
      ).join("\n\n"),
      published: true,
    },
  });
  try {
    await page.goto("/posts/" + slug);
    await page.locator(".article-content p").nth(6).scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(
              localStorage.getItem("blog-reading-position-v2") ??
                '{"items":[]}',
            ).items[0]?.ratio ?? 0,
        ),
      )
      .toBeGreaterThan(0.05);
    const captured = await page.evaluate(() => {
      const article = document.getElementById("article")!,
        p = article.querySelectorAll<HTMLElement>(".article-content p")[18];
      window.scrollTo({
        top: p.getBoundingClientRect().top + scrollY + 30,
        behavior: "instant",
      });
      window.dispatchEvent(new Event("scroll"));
      const ratio =
        (scrollY - (article.getBoundingClientRect().top + scrollY)) /
        (article.offsetHeight - innerHeight);
      const old = JSON.parse(localStorage.getItem("blog-reading-position-v2")!)
        .items[0].ratio;
      return { ratio, old };
    });
    expect(captured.ratio - captured.old).toBeGreaterThan(0.05);
    await page
      .getByRole("link", { name: /，首页$/ })
      .evaluate((link: HTMLAnchorElement) => link.click());
    await expect(page).toHaveURL("/");
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("blog-reading-position-v2")!)
              .items[0].ratio,
        ),
      )
      .toBeCloseTo(captured.ratio, 2);
  } finally {
    await request.delete("/api/posts/" + slug, { headers });
  }
});

test("long article navigation follows the reader on desktop and mobile", async ({
  page,
  request,
}) => {
  const login = await request.post("/api/login", {
    data: { username: "test-admin", password: "test-only" },
  });
  const headers = {
    Authorization: "Bearer " + (await login.json()).data.token,
  };
  const slug = "toc-" + randomUUID();
  const result = await request.post("/api/posts", {
    headers: { ...headers, "Idempotency-Key": randomUUID() },
    data: {
      title: "TOC article",
      slug,
      content: Array.from(
        { length: 45 },
        (_, i) =>
          "## Chapter " + i + "\n\n" + "Long paragraph. ".repeat(i < 43 ? 24 : 3),
      ).join("\n\n"),
      published: true,
    },
  });
  expect(result.ok()).toBe(true);
  try {
    await page.goto("/posts/" + slug);
    await test.step("scrolling the article reveals the active link", async () => {
      const links = page.locator("aside nav").getByRole("link");
      const meter = page.getByRole("progressbar", { name: "正文阅读进度" });
      await expect(meter).toHaveAttribute("aria-valuenow", "0");
      await expect(page.locator('header nav [aria-current="page"]')).toHaveText(
        "博客",
      );
      await links.last().scrollIntoViewIfNeeded();
      await expect(links.first()).not.toBeInViewport();
      const chapter = page.getByRole("heading", {
        name: "Chapter 3",
        exact: true,
      });
      await chapter.evaluate((el) =>
        el.scrollIntoView({ behavior: "instant" }),
      );
      await expect(links.nth(3)).toHaveAttribute("aria-current", "location");
      await expect(links.nth(3)).toBeInViewport({ ratio: 1 });
      const tip = () =>
        page
          .locator(".toc-desktop nav")
          .evaluate((el) => parseFloat(getComputedStyle(el, "::after").top));
      const startY = await tip();
      await page.evaluate(() => window.scrollBy(0, 90));
      await expect.poll(tip).toBeGreaterThan(startY + 1);
      await expect(links.nth(3)).toHaveAttribute("aria-current", "location");
    });
    await test.step("a desktop jump pins the selected link and moves only the trail", async () => {
      const link = page.locator(".toc-desktop nav a").last();
      await link.scrollIntoViewIfNeeded();
      const jump = await link.evaluate(async (target: HTMLAnchorElement) => {
        const nav = target.parentElement!;
        const destination = target.offsetTop;
        const initial = nav.scrollTop;
        const tip = () => parseFloat(getComputedStyle(nav, "::after").top);
        const start = tip();
        let moved = false;
        let pinned = true;
        let drift = 0;
        let peak = 0;
        const sample = () => {
          const position = tip();
          moved ||= position > start + 1 && position < destination - 1;
          peak = Math.max(peak, position);
          pinned &&= target.getAttribute("aria-current") === "location";
          drift = Math.max(drift, Math.abs(nav.scrollTop - initial));
        };
        window.addEventListener("scroll", sample);
        const done = new Promise<void>((resolve) =>
          window.addEventListener("scrollend", () => resolve(), { once: true }),
        );
        target.click();
        await done;
        window.removeEventListener("scroll", sample);
        return { moved, pinned, drift, overshoot: peak - destination };
      });
      expect(jump.moved).toBe(true);
      expect(jump.pinned).toBe(true);
      expect(jump.drift).toBe(0);
      expect(jump.overshoot).toBeLessThanOrEqual(1);
      await expect(link).toHaveAttribute("aria-current", "location");
    });
    await test.step("interrupting a jump releases the last screen for manual reading", async () => {
      await page.setViewportSize({ width: 1280, height: 980 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const links = page.locator(".toc-desktop nav a");
      await links.nth(43).click();
      await page.waitForFunction(() => scrollY > 100);
      await page.mouse.move(400, 400);
      await page.mouse.wheel(0, -60);
      await expect(links.nth(43)).not.toHaveAttribute("aria-current", "location");
      await page.evaluate(() =>
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
      );
      await expect(links.last()).toHaveAttribute("aria-current", "location");
      // The same fragment is still in the URL; selecting it again must work.
      await links.nth(43).click();
      await expect(links.nth(43)).toHaveAttribute("aria-current", "location");
    });
    await test.step("a direct link to the penultimate section releases on manual reading", async () => {
      const links = page.locator(".toc-desktop nav a");
      const hash = await links.nth(43).getAttribute("href");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.goto("/posts/" + slug + hash);
      await expect(links.nth(43)).toHaveAttribute("aria-current", "location");
      await page.mouse.move(400, 400);
      await page.mouse.wheel(0, -1100);
      await expect(links.nth(43)).not.toHaveAttribute("aria-current", "location");
      await page.keyboard.press("End");
      await expect(links.last()).toHaveAttribute("aria-current", "location");
    });
    await test.step("the mobile sheet follows the chapter without moving the page until selection", async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const trigger = page.getByRole("button", { name: "打开文章目录" });
      const sheet = page.getByRole("dialog", { name: "文章目录" });
      const headings = page.locator(".article-content h2");
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(trigger).toHaveAccessibleDescription("第 1 节，共 45 节");
      const initial = (await trigger.boundingBox())!;
      const meter = page.getByRole("progressbar", { name: "正文阅读进度" });
      await expect(meter).toHaveAttribute("aria-valuenow", "0");
      expect(initial.y).toBeGreaterThan(844 - 90);
      expect(initial.y + initial.height).toBeLessThanOrEqual(844 - 20);
      expect(initial.x + initial.width / 2).toBeCloseTo(195, 0);
      await headings.nth(34).evaluate((el) => el.scrollIntoView());
      await expect(trigger).toHaveAccessibleDescription("第 35 节，共 45 节");
      const read = Number(await meter.getAttribute("aria-valuenow"));
      expect(read).toBeGreaterThan(70);
      expect(read).toBeLessThan(85);
      const width = async () => (await trigger.boundingBox())!.width;
      await expect.poll(width).toBeLessThan(initial.width * 0.6);
      expect(await width()).toBeGreaterThanOrEqual(44);
      await page.evaluate(() => window.scrollBy(0, -48));
      await expect.poll(width).toBeGreaterThanOrEqual(initial.width);
      await expect(trigger).toContainText("34/45");
      await headings.nth(34).evaluate((el) => el.scrollIntoView());
      const start = await page.evaluate(() => scrollY);
      await trigger.click();
      await expect(sheet.locator('[aria-current="location"]')).toBeInViewport({
        ratio: 1,
      });
      await sheet.getByRole("link").first().scrollIntoViewIfNeeded();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      expect(await page.evaluate(() => scrollY)).toBe(start);
      await trigger.click();
      const link = sheet.getByRole("link", { name: "Chapter 12", exact: true });
      const hash = await link.getAttribute("href");
      await link.click();
      await expect(sheet).toBeHidden();
      await expect.poll(() => page.evaluate(() => location.hash)).toBe(hash);
      await expect(trigger).toHaveAccessibleDescription("第 13 节，共 45 节");
      expect(Number(await meter.getAttribute("aria-valuenow"))).toBeLessThan(
        read,
      );
      const header = (await page.locator("header.site-header").boundingBox())!;
      const target = (await headings.nth(12).boundingBox())!;
      expect(target.y).toBeGreaterThanOrEqual(header.y + header.height);
      expect(target.y + target.height).toBeLessThan(initial.y);
      await expect(headings.nth(12)).toBeFocused();
      await trigger.click();
      const close = sheet.getByRole("button", { name: "收起目录" });
      await expect(close).toBeVisible();
      expect((await close.boundingBox())!.y).toBeCloseTo(initial.y, 0);
      await close.click();
      await expect(sheet).toBeHidden();
      await expect(trigger).toBeFocused();
      await page
        .locator(".article-content")
        .evaluate((el) =>
          el.scrollIntoView({ block: "end", behavior: "instant" }),
        );
      await expect(meter).toHaveAttribute("aria-valuenow", "100");
      await expect(trigger.locator(".reading-arc")).toHaveCSS(
        "stroke-dashoffset",
        /^0(?:px|%)?$/,
      );
      expect(await page.evaluate(() => scrollY + innerHeight)).toBeLessThan(
        await page.evaluate(() => document.documentElement.scrollHeight),
      );
    });
  } finally {
    await request.delete("/api/posts/" + slug, { headers });
  }
});
