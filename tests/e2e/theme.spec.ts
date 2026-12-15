import { expect, test, type Page } from "@playwright/test";

async function selectMode(page: Page, label: string) {
  await page.getByRole("button", { name: "切换主题" }).click();
  await page.getByRole("menuitem", { name: label }).click();
}

test("each scene loads on demand without replacing or fetching stylesheets", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/archive");
  await selectMode(page, "浅色");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme-preference", "light");
  await expect(page.locator(".glow-still")).toBeVisible();
  await expect(page.locator(".glow-orbs")).toHaveCount(0);
  const scripts = new Set<string>();
  const styles: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.add(request.url());
    if (request.resourceType() === "stylesheet") styles.push(request.url());
  });
  const sheets = () =>
    page
      .locator('link[rel="stylesheet"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  const initial = await sheets();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(".glow-orbs")).toHaveCount(1);
  const lightScripts = scripts.size;
  expect(lightScripts).toBeGreaterThan(0);
  await selectMode(page, "深色");
  await expect(root).toHaveAttribute("data-mode", "dark");
  await expect(page.locator(".responsive-sky")).toHaveAttribute(
    "data-active",
    "true",
  );
  await expect(page.locator(".glow-orbs")).toHaveCount(0);
  expect(scripts.size).toBeGreaterThan(lightScripts);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".responsive-sky")).toHaveAttribute(
    "data-active",
    "false",
  );
  await expect(page.locator(".sky-picture")).toBeVisible();
  expect(await sheets()).toEqual(initial);
  expect(styles).toEqual([]);
});

test("blocked storage and unsupported transitions still allow manual and system modes", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage unavailable", "SecurityError");
      },
    });
    Object.defineProperty(document, "startViewTransition", {
      value: undefined,
    });
  });
  await page.goto("/");
  await expect(page.locator(".night-sky")).toBeVisible();
  await selectMode(page, "浅色");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await selectMode(page, "跟随系统");
  await expect(page.locator(".night-sky")).toBeVisible();
});

test("dark notes controls use the same colors before and after hydration", async ({
  context,
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await context.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.goto("/notes");
  const sample = () =>
    page.evaluate(() => {
      const style = (selector: string, pseudo?: string) =>
        getComputedStyle(document.querySelector(selector)!, pseudo);
      return {
        selected: style(".ant-segmented-item-selected").backgroundColor,
        text: style(".ant-segmented-item-selected").color,
        placeholder: style(".editorial-search input", "::placeholder").color,
        search: style('header button[aria-label="搜索"]').color,
        header: style("header").backgroundColor,
        scheme: style("html").colorScheme,
      };
    });
  await expect(page.locator(".night-sky")).toBeVisible();
  const initial = await sample();
  expect(initial.scheme).toBe("dark");
  expect(initial.selected).toBe("rgb(16, 21, 33)");
  expect(initial.placeholder).toBe("rgb(160, 173, 185)");
  await page.unroute("**/_next/static/**/*.js");
  await page.reload();
  await expect(page.locator(".responsive-sky")).toHaveAttribute(
    "data-active",
    "true",
  );
  expect(await sample()).toEqual(initial);
});

test("manual choices sync across tabs and restoring system follows each device", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await other.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await other.goto("/archive");
  await expect(other.locator(".night-sky")).toBeVisible();
  await selectMode(page, "浅色");
  await expect(other.locator(".night-sky")).toBeHidden();
  await other.emulateMedia({ colorScheme: "light" });
  await other.emulateMedia({ colorScheme: "dark" });
  await expect(other.locator("html")).toHaveAttribute(
    "data-theme-preference",
    "light",
  );
  await expect(other.locator(".night-sky")).toBeHidden();
  await selectMode(page, "跟随系统");
  await expect(other.locator(".night-sky")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();
  await expect(page.locator(".night-sky")).toBeHidden();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator(".night-sky")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "default");
});

test("mode changes respect reduced motion and do not animate equivalent preferences", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (callback) => {
      document.documentElement.dataset.revealed = "true";
      return start(callback);
    };
  });
  await page.goto("/posts/e2e-public");
  const root = page.locator("html");
  const diagram = page
    .getByRole("img", { name: "Mermaid 图表" })
    .locator("svg");
  await expect(diagram).toBeVisible();
  const before = await diagram
    .locator(".node rect")
    .first()
    .evaluate((el) => getComputedStyle(el).fill);
  await selectMode(page, "浅色");
  await selectMode(page, "浅色");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await selectMode(page, "深色");
  await expect(root).toHaveCSS("color-scheme", "dark");
  await expect(root).not.toHaveAttribute("data-revealed");
  await expect
    .poll(() =>
      diagram
        .locator(".node rect")
        .first()
        .evaluate((el) => getComputedStyle(el).fill),
    )
    .not.toBe(before);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await selectMode(page, "浅色");
  await expect(root).toHaveAttribute("data-revealed", "true");
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(root).not.toHaveAttribute("data-theme-reveal");
});
