import { it, expect } from "vitest";
import { encode, decode } from "./codec";
import { formatJson } from "./json";
it("JSONの字句を保持", () => {
  const original = JSON.stringify({
    x: 'a \\" :[]{} , \n',
    y: [true, null, {}, []],
  });
  expect(formatJson(original, 4)).toBe(
    JSON.stringify(JSON.parse(original), null, 4),
  );
  const raw = '{"n":9007199254740993,"n":1.00e+50}';
  expect(formatJson(formatJson(raw, 2), 0)).toBe(raw);
});
it("不正な構文と過剰な入れ子", () => {
  expect(() => formatJson('{\n"a":}', 2)).toThrow("2行");
  expect(() => formatJson("[".repeat(257) + "]".repeat(257), 2)).toThrow("256");
});
it("UTF-8とURLの往復", () => {
  for (const url of [true, false])
    for (const text of ["日本語🎉", "\ufeffa", "ABC".repeat(5000)])
      expect(decode(encode(text, url), url)).toBe(text);
  expect(encode("😀", true)).toBe("8J-YgA");
  expect(decode("YQ==\n", false)).toBe("a");
});
it.each(["A", "@@", "Zg=", "Zg===", "AB==", "/w==", "8J-YgA"])(
  "不正データ %s",
  (s) => expect(() => decode(s, false)).toThrow(),
);
