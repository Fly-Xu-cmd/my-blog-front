import { expect, test, type Page } from "@playwright/test";

async function selectMode(page: Page, label: "浅色" | "深色") {
  await page.getByRole("button", { name: `切换到${label}模式` }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme-preference",
    label === "深色" ? "dark" : "light",
  );
}

test("one theme override reaches the article, diagram and portal controls", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/posts/e2e-public");
  const node = page.locator(".article-content svg .node rect").first();
  await expect(node).toBeVisible();
  await page.addStyleTag({
    content: `:root[data-theme][data-mode="dark"] {
      --font-sans: serif;
      --size-page: 2.125rem;
      --reading-heading-size: 27px;
      --reading-leading: 2;
      --color-diagram-node: #694283;
      --color-overlay: rgba(32, 10, 44, 0.65);
      --radius-lg: 1.25rem;
    }`,
  });
  await selectMode(page, "深色");
  await expect(page.locator("#article h1")).toHaveCSS("font-size", "34px");
  await expect(page.locator(".article-content h2").first()).toHaveCSS(
    "font-size",
    "27px",
  );
  await expect(page.locator(".article-content")).toHaveCSS(
    "line-height",
    "32px",
  );
  await expect(node).toHaveCSS("fill", "rgb(105, 66, 131)");
  // A cached diagram must not mask a change to the same mode's palette.
  await selectMode(page, "浅色");
  await expect(node).not.toHaveCSS("fill", "rgb(105, 66, 131)");
  await page.addStyleTag({
    content:
      ':root[data-theme][data-mode="dark"] { --color-diagram-node: #316782; }',
  });
  await selectMode(page, "深色");
  await expect(node).toHaveCSS("fill", "rgb(49, 103, 130)");
  await page.getByRole("button", { name: "搜索", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCSS("border-radius", "20px");
  await expect(page.locator('[data-slot="dialog-overlay"]')).toHaveCSS(
    "background-color",
    "rgba(32, 10, 44, 0.65)",
  );
  await expect(page.getByRole("dialog")).toHaveCSS("font-family", "serif");
});

test("each scene loads on demand without replacing or fetching stylesheets", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/archive");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme-preference", "system");
  await expect(page.locator(".theme-icon-light")).toBeVisible();
  await expect(page.locator(".glow-still")).toBeVisible();
  await expect(page.locator(".glow-orbs")).toHaveCount(0);
  const still = page.locator(".glow-still");
  const initialGradient = await still.evaluate(
    (el) => getComputedStyle(el).backgroundImage,
  );
  expect(initialGradient).toContain("radial-gradient");
  await page.addStyleTag({
    content: ":root[data-theme] { --glow-color-1: rgb(11, 22, 33); }",
  });
  await expect(still).not.toHaveCSS("background-image", initialGradient);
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
  await expect(
    page.locator(".glow-orbs [style*='radial-gradient']").first(),
  ).toHaveCSS("background-image", /rgb\(11, 22, 33\)/);
  const lightScripts = scripts.size;
  expect(lightScripts).toBeGreaterThan(0);
  await selectMode(page, "深色");
  await expect(root).toHaveAttribute("data-mode", "dark");
  await expect(page.locator(".responsive-sky")).toHaveAttribute(
    "data-active",
    "true",
  );
  await page.addStyleTag({
    content: ":root[data-theme] { --sky-star-cycle: 8s; --sky-star-step: 1s; }",
  });
  await expect(page.locator(".sky-glimmer").nth(1)).toHaveCSS(
    "animation-duration",
    "9s",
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
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme-preference",
    "system",
  );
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
        selected: style(".editorial-note-types input:checked + span")
          .backgroundColor,
        radius: style(".editorial-note-types input:checked + span")
          .borderRadius,
        font: style(".editorial-search input").fontFamily,
        text: style(".editorial-note-types input:checked + span").color,
        placeholder: style(".editorial-search input", "::placeholder").color,
        search: style('header button[aria-label="搜索"]').color,
        header: style("header").backgroundColor,
        scheme: style("html").colorScheme,
      };
    });
  await expect(page.locator(".night-sky")).toBeVisible();
  const initial = await sample();
  expect(initial.scheme).toBe("dark");
  expect(initial.selected).toBe("rgb(29, 41, 58)");
  expect(initial.placeholder).toBe("rgb(158, 172, 187)");
  await page.unroute("**/_next/static/**/*.js");
  await page.reload();
  await expect(page.locator(".responsive-sky")).toHaveAttribute(
    "data-active",
    "true",
  );
  expect(await sample()).toEqual(initial);
});

test("system changes apply until a manual choice persists and syncs across tabs", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await other.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await other.goto("/archive");
  await expect(other.locator(".night-sky")).toBeVisible();
  await expect(page.locator(".theme-icon-light")).toBeVisible();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator(".theme-icon-dark")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();
  await selectMode(page, "浅色");
  await expect(other.locator(".night-sky")).toBeHidden();
  await other.emulateMedia({ colorScheme: "light" });
  await other.emulateMedia({ colorScheme: "dark" });
  await expect(other.locator("html")).toHaveAttribute(
    "data-theme-preference",
    "light",
  );
  await expect(other.locator(".night-sky")).toBeHidden();
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
    "light",
  );
  await expect(page.locator(".night-sky")).toBeHidden();
  await page.getByRole("button", { name: "切换到深色模式" }).press("Space");
  await expect(other.locator(".night-sky")).toBeVisible();
  await expect(page.locator(".night-sky")).toBeVisible();
  await other.evaluate(() => localStorage.removeItem("theme"));
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme-preference",
    "system",
  );
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator(".night-sky")).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "default");
});

test("the cord and theme reveal only animate when motion is allowed", async ({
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
  const spark = page.locator(".theme-spark");
  const bead = page.locator(".theme-bead");
  await expect(spark).toHaveCSS("animation-name", "none");
  const rest = await bead.boundingBox();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await selectMode(page, "深色");
  await expect(spark).toHaveCSS("animation-name", "none");
  expect(await bead.boundingBox()).toEqual(rest);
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
  await expect(spark).toHaveCSS("animation-name", "cord-light");
  await expect(root).toHaveAttribute("data-revealed", "true");
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(root).not.toHaveAttribute("data-theme-reveal");
});

test("a second press interrupts the reveal and a burst preserves every choice", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.goto("/");
  const button = page.getByRole("button", { name: "切换到深色模式" });
  await expect(button).toBeVisible();
  const root = page.locator("html");
  const box = (await button.boundingBox())!;
  // Locator.click waits for the snapshot to clear, hiding intercepted presses.
  const press = () =>
    page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.addStyleTag({
    content: ":root[data-theme] { --duration-reveal: 2s; }",
  });
  await press();
  await expect(root).toHaveAttribute("data-mode", "dark");
  await expect(root).toHaveAttribute("data-theme-reveal", "");
  for (const mode of ["light", "dark", "light"]) {
    await press();
    await expect(root).toHaveAttribute("data-mode", mode);
    await expect(root).not.toHaveAttribute("data-theme-reveal");
  }
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
    "light",
  );
  await page.waitForTimeout(550);
  await button.press("Enter");
  await expect(root).toHaveAttribute("data-theme-reveal", "");
  await page.keyboard.press("Enter");
  await expect(root).not.toHaveAttribute("data-theme-reveal");
  await expect(root).toHaveAttribute("data-mode", "light");
});

test("a click on search during the reveal reaches the live button", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.goto("/notes");
  await page.addStyleTag({
    content: ":root[data-theme] { --duration-reveal: 2s; }",
  });
  const search = page.getByRole("button", { name: "搜索", exact: true });
  const box = (await search.boundingBox())!;
  await selectMode(page, "深色");
  await expect(page.locator("html")).toHaveAttribute("data-theme-reveal", "");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("nudging the glass bead swings it, pulling down switches once", async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.goto("/notes");
  await expect(
    page.getByRole("button", { name: "切换到深色模式" }),
  ).toBeVisible();
  const bead = page.locator(".theme-bead");
  const center = () =>
    bead.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
  const rest = await center();
  await page.mouse.move(rest.x, rest.y);
  await page.mouse.down();
  await page.mouse.move(rest.x + 24, rest.y, { steps: 4 });
  expect((await center()).x).toBeGreaterThan(rest.x + 10);
  await page.mouse.up();
  await expect.poll(center).toEqual(rest);
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme-preference",
    "system",
  );
  await page.mouse.move(rest.x, rest.y);
  await page.mouse.down();
  await page.mouse.move(rest.x, rest.y + 24, { steps: 4 });
  expect((await center()).y).toBeGreaterThan(rest.y + 10);
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme-preference",
    "dark",
  );
  await expect.poll(center).toEqual(rest);
});
