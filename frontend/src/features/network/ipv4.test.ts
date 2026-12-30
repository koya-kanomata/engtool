import { it, expect } from "vitest";
import { parseRange, subnet, overlaps } from "./ipv4";
it.each([
  ["0.0.0.0/0", "0.0.0.0", "255.255.255.255", "4,294,967,294"],
  ["192.168.1.2/24", "255.255.255.0", "192.168.1.255", "254"],
  ["192.168.1.2/30", "255.255.255.252", "192.168.1.3", "2"],
  ["255.255.255.255/31", "255.255.255.254", "なし", "2"],
  ["255.255.255.255/32", "255.255.255.255", "なし", "1"],
])("%s", (ip, mask, broadcast, count) => {
  const rows = Object.fromEntries(subnet(ip));
  expect(rows["サブネットマスク"]).toBe(mask);
  expect(rows["ブロードキャストアドレス"]).toBe(broadcast);
  expect(rows["利用可能なホスト数"]).toBe(count);
});
it.each([
  "1.2.3",
  "1.2.3.4/",
  "1.2.3.4/-1",
  "1.2.3.4/33",
  "1.2.3.4/2/3",
  "01.0.0.1",
  "256.0.0.0",
])("拒否 %s", (s) => expect(() => parseRange(s)).toThrow());
it("包含・同一・隣接・単独IP", () => {
  const data = overlaps("10.0.0.1/25\n10.0.0.127\n10.0.0.128/25\n10.0.0.0/25");
  expect(data.normalized[0][1]).toBe("10.0.0.0/25");
  expect(data.pairs).toHaveLength(3);
  expect(data.pairs[1][1]).toContain("同一");
  expect(data.pairs[2][1]).toContain("含まれる");
  expect(() => overlaps("10.0.0.1\n\n10.0.0.256")).toThrow("3行目");
});
