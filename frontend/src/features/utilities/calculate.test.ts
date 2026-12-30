import { it, expect } from "vitest";
import { calculate, mode } from "./calculate";
it("UTF-8", () =>
  expect(calculate("url", { input: "%E3%81%82", action: "decode" })).toBe(
    "あ",
  ));
it("JSTと負のミリ秒", () =>
  expect(calculate("timestamp", { input: "-1", unit: "ms", zone: "JST" })).toBe(
    "1970-01-01 08:59:59.999 JST",
  ));
it("日時から秒", () =>
  expect(
    calculate("timestamp", {
      date: "1970-01-01T09:00",
      action: "date",
      zone: "JST",
    }),
  ).toBe("0"));
it("大きな整数", () =>
  expect(
    calculate("number-base", { input: "20000000000001", base: "16" }),
  ).toContain("9007199254740993"));
it("ファイル優先", () =>
  expect(calculate("hash", { input: "x" }, new ArrayBuffer(0))).toContain(
    "MD5  d41d8cd98f00b204e9800998ecf8427e",
  ));
it("文字種", () =>
  expect(
    calculate("password-generator", {
      g0: "on",
      g2: "on",
      size: "20",
      count: "2",
      exclude: "on",
    })
      .split("\n")
      .every(
        (s) =>
          s.length === 20 &&
          /[A-Z]/.test(s) &&
          /[0-9]/.test(s) &&
          !/[IlO01]/.test(s),
      ),
  ).toBe(true));
it("特殊ビット", () => {
  for (let i = 0; i < 4096; i++)
    expect(mode(mode(i.toString(8).padStart(3, "0")).symbolic).n).toBe(i);
});
it("cron", () => {
  expect(
    calculate("cron", { input: "*/5 * * * *", zone: "Asia/Tokyo" }),
  ).toContain("次回");
  expect(() =>
    calculate("cron", { input: "61 * * * *", zone: "UTC" }),
  ).toThrow();
});
it("差分", () =>
  expect(
    calculate("diff", { input: "a b\nold", other: "ab\nnew", ignore: "on" }),
  ).toContain("- old\n+ new"));
it("グループ", () =>
  expect(
    calculate("regex", { input: "(a)b", flags: "g", other: "cab" }),
  ).toContain('位置 1  ["ab","a"]'));
