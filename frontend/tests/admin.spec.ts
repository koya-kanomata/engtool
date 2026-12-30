import { test, expect } from "@playwright/test";
test.skip(!process.env.ET_ISOLATED_ADMIN, "隔離環境専用");
for (const colorScheme of ["light", "dark"] as const)
  test("管理画面 " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.emulateMedia({ colorScheme });
    await page.goto("/admin");
    await page.getByLabel("管理者名").fill("browseradmin");
    await page.getByLabel("パスワード").fill(process.env.ET_ISOLATED_ADMIN!);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("ログイン").click();
    await expect(button("ログアウト")).toBeVisible();
    await page.getByLabel("集計単位").selectOption("week");
    page.on("dialog", (d) => d.accept());
    for (const name of [
      "利用統計",
      "ツール",
      "カテゴリ",
      "保存期間",
      "お知らせ",
    ]) {
      await button(name).click();
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name,
      ).toBeLessThanOrEqual(390);
      if (name === "ツール") {
        const row = page.locator(".line").filter({ hasText: "DNS正引き" });
        await row.getByText("非公開にする").click();
        await row.getByText("公開する").click();
        await expect(row.getByText("非公開にする")).toBeVisible();
      }
      if (name === "カテゴリ") {
        await button("保存").first().click();
        await expect(page.getByText("保存しました。")).toBeVisible();
      }
      if (name === "保存期間") {
        await page.getByLabel("匿名統計の保存日数").fill("100");
        await button("変更を保存").click();
        await expect(page.getByText("保存しました。")).toBeVisible();
      }
    }
    const title = "動作確認" + colorScheme,
      updated = "変更済み" + colorScheme;
    await page.getByLabel("タイトル").first().fill(title);
    await page.getByLabel("本文").first().fill("テスト告知");
    await page.getByLabel("公開する").first().check();
    await button("登録").click();
    await page.getByText("公開 · " + title).click();
    const home = page;
    const news = home.waitForResponse((r) =>
      r.url().endsWith("/api/v1/announcements"),
    );
    await home.goto("/");
    expect((await news).status()).toBe(200);
    await expect(
      home.locator("summary").filter({ hasText: title }),
    ).toBeVisible();
    await page.goto("/admin");
    await button("お知らせ").click();
    await page.getByText("公開 · " + title).click();
    const editor = page.locator("details").filter({ hasText: title });
    await editor.getByLabel("タイトル").fill(updated);
    await editor.getByText("更新").click();
    await page.getByText("公開 · " + updated).click();
    await page
      .locator("details")
      .filter({ hasText: updated })
      .getByText("削除")
      .click();
    await expect(page.getByText("公開 · " + updated)).toHaveCount(0);
    await expect(page.getByText("保存しました。")).toBeVisible();
    const publicNews = await page.request.get("/api/v1/announcements");
    expect(publicNews.status()).toBe(200);
    expect(
      (await publicNews.json()).some(
        (n: { title: string }) => n.title === updated,
      ),
    ).toBe(false);
    await button("ログアウト").click();
    await expect(button("ログイン")).toBeVisible();
    await page.reload();
    await expect(button("ログイン")).toBeVisible();
  });
