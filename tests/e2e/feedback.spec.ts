import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
let submittedMessage = "";
test("feedback prevents empty submissions and keeps drafts after Escape", async ({ page }) => {
  await page.goto("/posts/e2e-public");
  const trigger = page.getByRole("button", { name: "纠错与反馈", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "纠错与反馈" });
  const content = dialog.getByLabel("反馈内容");
  await content.fill("   ");
  await dialog.getByRole("button", { name: "私下发送给作者" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("请填写具体内容");
  await content.fill("暂存的阅读疑问");
  await dialog.getByLabel("反馈类型").selectOption("QUESTION");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(content).toHaveValue("暂存的阅读疑问");
  await expect(dialog.getByLabel("反馈类型")).toHaveValue("QUESTION");
});

test("private feedback retries a lost response with the same key and cannot be read anonymously", async ({
  page,
  request,
}) => {
  const prose =
    "Private feedback " +
    randomUUID() +
    " <script>window.feedbackAttack=1</script>";
  submittedMessage = prose;
  await page.addInitScript(() => {
    Object.defineProperty(crypto, "randomUUID", { value: undefined });
  });
  await page.goto("/posts/e2e-public");
  await page.getByRole("button", { name: "纠错与反馈", exact: true }).click();
  const modal = page.getByRole("dialog", { name: "纠错与反馈", exact: true });
  await modal.getByLabel("反馈内容", { exact: true }).fill(prose);
  await modal
    .getByLabel("联系邮箱（选填）", { exact: true })
    .fill("reader@example.com");
  let first = "",
    second = "";
  const lost = async (route: import("@playwright/test").Route) => {
    first = route.request().postDataJSON().submissionId;
    await route.fetch();
    await route.abort("failed");
  };
  await page.route("**/api/feedback", lost);
  await modal
    .getByRole("button", { name: "私下发送给作者", exact: true })
    .click();
  await expect(modal.getByRole("alert")).toBeVisible();
  const retryButton = modal.getByRole("button", {
    name: "私下发送给作者",
    exact: true,
  });
  await expect(retryButton).toHaveAttribute("aria-busy", "false");
  await expect(retryButton).toBeEnabled();
  await page.unroute("**/api/feedback", lost);
  page.on("request", (r) => {
    if (r.method() === "POST" && new URL(r.url()).pathname === "/api/feedback")
      second = r.postDataJSON().submissionId;
  });
  await modal
    .getByRole("button", { name: "私下发送给作者", exact: true })
    .click();
  await expect(modal).not.toBeVisible();
  expect(second).toBe(first);
  expect((await request.get("/api/feedback")).status()).toBe(401);
  expect(await page.evaluate(() => "feedbackAttack" in window)).toBe(false);
  const auth = (
    await (
      await request.post("/api/login", {
        data: { username: "test-admin", password: "test-only" },
      })
    ).json()
  ).data;
  const inbox = (
    await (
      await request.get("/api/feedback?pageSize=50", {
        headers: { Authorization: "Bearer " + auth.token },
      })
    ).json()
  ).data;
  expect(
    inbox.filter((r: { message: string }) => r.message === prose),
  ).toHaveLength(1);
  expect(await (await request.get("/posts/e2e-public")).text()).not.toContain(
    prose,
  );
});
test("article hides the pending discussion entry and shares a directly usable canonical URL", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          (window as unknown as { copied: string }).copied = text;
        },
      },
    });
    Object.defineProperty(navigator, "share", {
      value: async (data: ShareData) => {
        (window as unknown as { shared: ShareData }).shared = data;
      },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/posts/e2e-public?highlight=example#search-1");
  await expect(page.locator("article header").getByRole("group", { name: "文章操作" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "GitHub 讨论" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "分享文章", exact: true }).click();
  await page.getByRole("menuitem", { name: "复制链接", exact: true }).click();
  expect(
    await page.evaluate(() => (window as unknown as { copied: string }).copied),
  ).toBe("http://127.0.0.1:3197/posts/e2e-public");
  await page.getByRole("button", { name: "分享文章", exact: true }).click();
  await page.getByRole("menuitem", { name: "系统分享", exact: true }).click();
  expect(
    await page.evaluate(
      () => (window as unknown as { shared: ShareData }).shared,
    ),
  ).toEqual({
    title: "E2E Public",
    text: expect.any(String),
    url: "http://127.0.0.1:3197/posts/e2e-public",
  });
  await expect(
    page.getByRole("button", { name: "生成分享卡片", exact: true }),
  ).toHaveCount(0);

});
test("admin reads private feedback as plain text and marks it resolved", async ({
  page,
}) => {
  test.skip(!process.env.ADMIN_E2E_DIR, "Requires paired admin");
  await page.goto("http://127.0.0.1:8000/user/login");
  await page.getByLabel("用户名").fill("test-admin");
  await page.getByLabel("密码", { exact: true }).fill("test-only");
  await page.getByRole("button", { name: /登\s*入/ }).click();
  await expect(page).toHaveURL(/welcome/);
  await page.goto("http://127.0.0.1:8000/manage/feedback");
  expect(submittedMessage).not.toBe("");
  const row = page
    .getByRole("row")
    .filter({ hasText: submittedMessage })
    .first();
  await expect(row).toContainText("reader@example.com");
  await expect(row.getByRole("link", { name: "E2E Public ↗" })).toHaveAttribute(
    "href",
    "http://127.0.0.1:3197/posts/e2e-public",
  );
  expect(await page.evaluate(() => "feedbackAttack" in window)).toBe(false);
  await row.locator(".ant-select").click();
  await page
    .locator(".ant-select-item-option-content")
    .filter({ hasText: /^已处理$/ })
    .click();
  await expect(page.getByText("反馈状态已更新", { exact: true })).toBeVisible();
  await expect(row).not.toBeVisible();
  await page.route("**/api/feedback-settings?scope=admin", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ ok: false, error: "config unavailable" }),
    }),
  );
  await page.getByRole("button", { name: "重新载入", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "保存讨论入口", exact: true }),
  ).toBeDisabled();
});
