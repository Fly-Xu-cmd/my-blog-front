import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("home keeps the title column aligned without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");
  const recent = page.getByRole("region", { name: "最近写下" });
  for (const width of [360, 1024, 1308]) {
    await page.setViewportSize({ width, height: 860 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const left = await recent
      .getByRole("heading", { level: 3 })
      .evaluateAll((titles) =>
        titles.map((title) => title.getBoundingClientRect().left),
      );
    expect(left.length).toBeGreaterThan(1);
    expect(new Set(left).size).toBe(1);
  }
});
test("article without headings has no empty TOC and keeps a centred reading column", async ({
  page,
}) => {
  await page.goto("/notes/e2e-note");
  await expect(page.getByText("文章目录", { exact: true })).toHaveCount(0);
  const column = page.locator(".article-without-toc");
  const box = await column.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(860);
  expect(
    Math.abs(box!.x + box!.width / 2 - page.viewportSize()!.width / 2),
  ).toBeLessThan(3);
});
test("removing the featured article preserves the start section boundary and other choices", async ({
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
  const original = (
    await (
      await request.get("/api/reading-entry?scope=admin", { headers })
    ).json()
  ).data;
  const post = (
    await (
      await request.get("/api/posts/e2e-public?scope=admin", { headers })
    ).json()
  ).data;
  const slug = "featured-delete-" + randomUUID();
  const featured = (
    await (
      await request.post("/api/posts", {
        headers: { ...headers, "Idempotency-Key": randomUUID() },
        data: {
          slug,
          title: "Temporary featured",
          content: "body",
          published: true,
        },
      })
    ).json()
  ).data;
  try {
    expect(
      (
        await request.put("/api/reading-entry", {
          headers,
          data: {
            revision: original.revision,
            featuredPostId: featured.id,
            startPostIds: [post.id],
            recommendedSeriesIds: [],
          },
        })
      ).ok(),
    ).toBe(true);
    expect((await request.delete("/api/posts/" + slug, { headers })).ok()).toBe(
      true,
    );
    await page.goto("/");
    const section = page.getByRole("region", { name: "从这里开始" });
    await expect(section).toBeVisible();
    await expect(section).toContainText("E2E Public");
    await expect(section).not.toContainText("Temporary featured");
    const recent = page.getByRole("region", { name: "最近写下" });
    const last = await recent.getByRole("article").last().boundingBox();
    const heading = await section
      .getByRole("heading", { name: "从这里开始" })
      .boundingBox();
    expect(heading!.y - last!.y - last!.height).toBeGreaterThanOrEqual(24);
    await expect(recent.getByRole("article").first()).toContainText(
      /约 \d+ 分钟/,
    );
  } finally {
    const latest = (
      await (
        await request.get("/api/reading-entry?scope=admin", { headers })
      ).json()
    ).data;
    await request.put("/api/reading-entry", {
      headers,
      data: { ...original, revision: latest.revision },
    });
    await request.delete("/api/posts/" + slug, { headers });
  }
});
