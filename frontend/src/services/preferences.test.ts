// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { save, execution, historyList } from "./preferences";
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});
it("初期状態で履歴も統計送信もなし", async () => {
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  execution("whois")(true, "example.com");
  await Promise.resolve();
  expect(request).not.toHaveBeenCalled();
  expect(localStorage.length).toBe(0);
});
it("検索条件は統計に含めない", async () => {
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  save("stats", true);
  save("historyEnabled", true);
  execution("whois")(true, "example.com");
  await Promise.resolve();
  expect(request).toHaveBeenCalledOnce();
  expect(request.mock.calls[0][1].body).not.toContain("example.com");
  expect(historyList()[0].label).toBe("example.com");
});
it("履歴期限と上限", () => {
  save("historyEnabled", true);
  save("history", [{ time: 1, label: "old" }]);
  expect(historyList()).toHaveLength(0);
  for (let i = 0; i < 55; i++) execution("cidr")(true, String(i));
  execution("hash")(true, "secret");
  expect(historyList()).toHaveLength(50);
  expect(historyList()[0].label).toBe("54");
});
