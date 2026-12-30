import { test, expect } from "@playwright/test";
for (const colorScheme of ["light", "dark"] as const) {
  test("Phase 3 モバイル " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 740 });
    await page.emulateMedia({ colorScheme });
    const tools = ["http-headers", "dns-lookup", "whois"].map((slug) => ({
      slug,
      name: slug,
      category: "network",
      description: "test",
    }));
    const long = "x".repeat(400);
    const responses: Record<string, unknown> = {
      categories: [{ name: "ネットワーク", slug: "network" }],
      tools,
      "http-headers": { "User-Agent": long },
      "dns-lookup": [
        { name: "example.com", type: "TXT", ttl: 60, value: long },
      ],
      whois: { source: "RDAP · test", raw: JSON.stringify({ name: long }) },
    };
    await page.route("**/api/**", (route) =>
      route.fulfill({
        json: responses[route.request().url().split("/").pop()!],
      }),
    );
    for (const { slug } of tools) {
      await page.goto("/network/" + slug);
      if (slug !== "http-headers") {
        if (slug === "dns-lookup")
          await page.getByRole("combobox").selectOption("TXT");
        await page.getByPlaceholder(/example.com/).fill("example.com");
        await page.getByPlaceholder(/example.com/).press("Enter");
      }
      await expect(page.locator(".results")).toContainText(long);
      if (slug === "whois")
        await page
          .locator("summary")
          .filter({ hasText: "生レスポンス" })
          .click();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(390);
    }
  });
}
