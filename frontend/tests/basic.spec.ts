import { test, expect } from "@playwright/test";
test("CIDRから重複チェックへ", async ({ page }) => {
  await page.goto("/network/cidr");
  await page.getByText("計算する").click();
  await expect(
    page.getByText("192.168.10.0/24", { exact: true }),
  ).toBeVisible();
  await page.getByRole("combobox").selectOption("31");
  await page.getByText("計算する").click();
  await expect(page.getByText(/RFC 3021/)).toBeVisible();
  await page.locator("aside").getByText("IPアドレス・CIDR重複チェック").click();
  await page.locator("textarea").fill("10.0.0.1\n10.0.0.0/8");
  await page.getByText("重複を確認").click();
  await expect(page.getByRole("status")).toHaveText("重複 1 組");
});
test("JSONのエラー・ダウンロード・送信なし", async ({ page }) => {
  await page.goto("/converter/json");
  await page.getByText("構文チェック", { exact: true }).waitFor();
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.getByLabel("入力", { exact: true }).fill("{]");
  await page.getByText("構文チェック", { exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("構文エラー");
  await page.getByLabel("入力", { exact: true }).fill('{"n":9007199254740993}');
  await page.getByText("整形", { exact: true }).click();
  await expect(page.getByLabel("結果", { exact: true })).toHaveValue(
    '{\n  "n": 9007199254740993\n}',
  );
  const download = page.waitForEvent("download");
  await page.getByText("JSONを保存").click();
  expect((await download).suggestedFilename()).toBe("result.json");
  expect(requests.filter((r) => r.startsWith("http"))).toEqual([]);
});
test("Base64URLとコピー", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/converter/base64");
  await page.getByRole("combobox").selectOption("url");
  await page.getByLabel("入力", { exact: true }).fill("😀");
  await page.getByText("エンコード", { exact: true }).click();
  await page.getByText("コピー", { exact: true }).click();
  await expect(page.getByText("コピー済み")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "8J-YgA",
  );
});
test("偽装ヘッダーを除外しIPレスポンスは保存禁止", async ({
  page,
  request,
}) => {
  const r = await request.get("/api/v1/network/my-ip", {
    headers: {
      "CF-Connecting-IP": "8.8.8.8",
      "X-Real-IP": "8.8.8.8",
      "X-Forwarded-For": "8.8.8.8",
    },
  });
  expect(r.ok()).toBeTruthy();
  expect(r.headers()["cache-control"]).toContain("no-store");
  expect((await r.json()).global).toBe(false);
  await page.goto("/network/my-ip");
  await expect(page.getByText("User-Agent", { exact: true })).toBeVisible();
});
