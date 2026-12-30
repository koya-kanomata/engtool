import { test, expect } from "@playwright/test";
const items = [
  ["converter", "url", "あ", "%E3%81%82"],
  ["converter", "timestamp", "0", "1970-01-01"],
  ["converter", "number-base", "42", "101010"],
  ["security", "hash", "abc", "SHA-512"],
  ["security", "password-generator", "", ""],
  ["linux", "chmod", "", "rwxr-xr-x"],
  ["linux", "cron", "", "次回"],
  ["development", "diff", "old", "- old"],
  ["development", "regex", "(a)", "位置 0"],
];
for (const colorScheme of ["light", "dark"] as const)
  test("Phase 4・5 " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await page.emulateMedia({ colorScheme });
    const tools = items.map(([category, slug]) => ({
      category,
      slug,
      name: slug,
      description: "test",
    }));
    const categories = [...new Set(tools.map((t) => t.category))].map(
      (slug) => ({ slug, name: slug }),
    );
    const events: string[] = [];
    await page.route("**/api/**", async (route) => {
      const path = route.request().url().split("/").pop();
      if (path === "statistics") {
        events.push(route.request().postData()!);
        await route.fulfill({ status: 204 });
        return;
      }
      await route.fulfill({ json: path === "categories" ? categories : tools });
    });
    for (const [category, slug, input, expected] of items) {
      await page.goto("/" + category + "/" + slug);
      if (input) await page.locator('[name="input"]').fill(input);
      if (slug === "regex") await page.locator('[name="other"]').fill("abc");
      if (slug === "diff")
        await page.locator('[name="other"]').fill("a".repeat(1000));
      if (slug === "url") await page.getByText("☆ お気に入りに追加").click();
      await page.getByRole("button", { name: "実行", exact: true }).click();
      await expect(page.locator(".results pre"), slug).toBeVisible();
      if (expected)
        await expect(page.locator(".results pre")).toContainText(expected);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        slug,
      ).toBeLessThanOrEqual(390);
    }
    expect(events).toHaveLength(0);
    await page.goto("/");
    await expect(page.locator(".personal a").first()).toHaveText("url");
    await page.getByText("履歴・プライバシー設定").click();
    await page.getByLabel("匿名利用統計に協力する").check();
    await page.getByLabel("最近のツール", { exact: false }).check();
    await page.locator(".personal a").first().click();
    await page.locator('[name="input"]').fill("private-example");
    await page.getByRole("button", { name: "実行", exact: true }).click();
    await expect
      .poll(() => events.some((e) => JSON.parse(e).page === "run"))
      .toBe(true);
    expect(events.join("")).not.toContain("private-example");
    await page.goto("/");
    await page.getByText("履歴・プライバシー設定").click();
    await expect(page.locator(".personal li")).toHaveCount(2);
    await page.getByLabel("匿名利用統計に協力する").uncheck();
    await expect
      .poll(() => events.some((e) => JSON.parse(e).page === "forget"))
      .toBe(true);
  });
