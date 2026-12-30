export function dotted(value: number) {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join(".");
}
export function parseRange(input: string) {
  const parts = input.trim().split("/");
  const octets = parts[0].split(".");
  if (
    octets.length !== 4 ||
    octets.some((x) => !/^(0|[1-9]\d{0,2})$/.test(x) || Number(x) > 255)
  )
    throw new Error(
      "IPv4は0〜255の整数4個をドットで区切り、先頭の余分な0を除いてください。",
    );
  if (parts.length > 2 || !/^([0-9]|[12]\d|3[0-2])$/.test(parts[1] ?? "32"))
    throw new Error("プレフィックス長は0〜32の整数で指定してください。");
  const prefix = Number(parts[1] ?? 32);
  const ip = octets.reduce((n, x) => n * 256 + Number(x), 0);
  // 32ビットのシフトで /0 を計算すると桁があふれるため、範囲は通常の数値で扱う。
  const size = 2 ** (32 - prefix);
  const start = Math.floor(ip / size) * size;
  const end = start + size - 1;
  return { prefix, size, start, end, canonical: dotted(start) + "/" + prefix };
}
export type Rows = [string, string][];
export function subnet(input: string): Rows {
  const { prefix, size, start, end, canonical } = parseRange(input);
  const offset = prefix >= 31 ? 0 : 1;
  return [
    ["正規化CIDR", canonical],
    ["ネットワークアドレス", dotted(start)],
    ["ブロードキャストアドレス", offset ? dotted(end) : "なし"],
    ["サブネットマスク", dotted(2 ** 32 - size)],
    ["ワイルドカードマスク", dotted(size - 1)],
    ["IPアドレス範囲", dotted(start) + " – " + dotted(end)],
    [
      "利用可能なホスト範囲",
      dotted(start + offset) + " – " + dotted(end - offset),
    ],
    ["総IPアドレス数", size.toLocaleString("en-US")],
    ["利用可能なホスト数", (size - 2 * offset).toLocaleString("en-US")],
  ];
}
export function overlaps(input: string) {
  const ranges = input.split(/\r?\n/).flatMap((line, i) => {
    if (!line.trim()) return [];
    try {
      return [{ ...parseRange(line), line: i + 1 }];
    } catch (error) {
      throw new Error(i + 1 + "行目：" + (error as Error).message);
    }
  });
  if (ranges.length < 2 || ranges.length > 100)
    throw new Error("IPv4またはCIDRを1行に1件、2〜100件入力してください。");
  const normalized: Rows = ranges.map((x) => [x.line + "行目", x.canonical]);
  const pairs: Rows = [];
  for (const [i, a] of ranges.entries()) {
    for (const b of ranges.slice(i + 1)) {
      if (a.end < b.start || b.end < a.start) continue;
      const relation =
        a.size === b.size
          ? "と同一"
          : a.size > b.size
            ? "を包含"
            : "に含まれる";
      pairs.push([
        a.line + "行目 " + a.canonical,
        b.line + "行目 " + b.canonical + relation,
      ]);
    }
  }
  return { normalized, pairs };
}
