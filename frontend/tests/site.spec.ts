import { expect, test } from "@playwright/test";
for (const width of [1280, 375]) {
  test("一覧と画面遷移 " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByText("公開準備中", { exact: true })).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByRole("searchbox").fill("DNS");
    await page
      .locator("main")
      .getByText("ネットワーク", { exact: true })
      .click();
    await page.reload();
    await expect(page.locator("h1")).toHaveText("ネットワーク");
    await page.locator("footer a").first().click();
    await expect(page.locator("h1")).toHaveText("サイトについて");
    await page.locator("footer a").last().click();
    await expect(page.locator("h1")).toHaveText("プライバシーポリシー");
    await page.goto("/network/unknown");
    await expect(page.locator("h1")).toHaveText("ページが見つかりません");
  });
}
