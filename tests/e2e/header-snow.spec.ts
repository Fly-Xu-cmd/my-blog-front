import { expect, test, type Locator } from "@playwright/test";

const winter = new Date("2026-12-16T12:00:00Z");
// Exercise the desktop canvas below 100% zoom, where device pixels are smaller
// in number than the CSS pixels covered by the header.
test.use({ deviceScaleFactor: 0.8 });

function coverage(canvas: Locator) {
  return canvas.evaluate((el: HTMLCanvasElement) => {
    const pixels = el
      .getContext("2d")!
      .getImageData(0, 0, el.width, el.height).data;
    let total = 0;
    for (let i = 3; i < pixels.length; i += 4) total += pixels[i];
    return total;
  });
}

test("seasonal snow yields to navigation and respects reduced motion independently of theme", async ({
  page,
}) => {
  await page.clock.setFixedTime(winter);
  await page.goto("/");
  const layers = page.locator("header.site-header canvas");
  await expect(layers).toHaveCount(2);
  const ground = layers.first(),
    air = layers.last();
  await expect(ground).toHaveCSS("pointer-events", "none");
  await page.evaluate(() => document.fonts.ready);
  const before = await coverage(ground);
  expect(before).toBeGreaterThan(0);
  const bottomCovered = await ground.evaluate((canvas: HTMLCanvasElement) => {
    const { width, height } = canvas;
    const row = canvas.getContext("2d")!.getImageData(0, height - 1, width, 1);
    return row.data.some((alpha, i) => i % 4 === 3 && alpha > 0);
  });
  expect(bottomCovered).toBe(true);
  const avatar = await page.locator("header.site-header img").boundingBox();
  const x = avatar!.x + avatar!.width / 2;
  const y = avatar!.y;
  await page.mouse.move(x - 38, y);
  await page.mouse.move(x + 38, y, { steps: 6 });
  await page.mouse.move(x - 38, y, { steps: 6 });
  const afterSweep = await coverage(ground);
  expect(afterSweep).toBeGreaterThanOrEqual(before);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "博客", exact: true })
    .click();
  await expect(page).toHaveURL(/\/allBlogs$/);
  await expect.poll(() => coverage(ground)).toBeLessThan(afterSweep);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => coverage(air)).toBe(0);
  const still = await coverage(ground);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "笔记", exact: true })
    .click();
  await expect(page).toHaveURL(/\/notes$/);
  expect(await coverage(ground)).toBe(still);
  await page.getByRole("button", { name: "切换到深色模式" }).click();
  await expect(page.locator(".theme-icon-dark")).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(layers).toHaveCount(2);
  await expect.poll(() => coverage(air)).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(() => coverage(air)).toBeGreaterThan(0);
  await page.clock.setFixedTime(new Date("2026-06-16T12:00:00Z"));
  await page.reload();
  await page.getByRole("button", { name: "切换到浅色模式" }).click();
  await expect(page.locator(".theme-icon-light")).toBeVisible();
  await expect(layers).toHaveCount(0);
});

test("tapping the snowy site avatar still opens home on a narrow touch screen", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  try {
    await page.clock.setFixedTime(winter);
    await page.goto(baseURL + "/notes");
    const ground = page.locator("header.site-header canvas").first();
    await expect(ground).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const home = page.getByRole("banner").getByRole("link", { name: /，首页$/ });
    const mark = home.locator(".home-mark");
    await expect(mark).toBeVisible();
    const before = await coverage(ground);
    await home.locator("img").tap();
    await expect(page).toHaveURL(baseURL + "/");
    await expect(mark).toBeHidden();
    await expect.poll(() => coverage(ground)).toBeLessThan(before);
    await page.locator(".theme-bead").tap();
    await expect(page.locator(".theme-icon-dark")).toBeVisible();
    await page.getByRole("button", { name: "网站导航" }).tap();
    await expect(page.getByRole("dialog")).toBeVisible();
  } finally {
    await page.close();
  }
});
