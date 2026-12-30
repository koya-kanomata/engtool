// JSON.parse は構文検証だけに使い、数値の桁・重複キー・エスケープを保持する。
export function formatJson(source: string, width: number) {
  try {
    JSON.parse(source);
  } catch {
    diagnose(source);
  }
  let depth = 0,
    quoted = false,
    escaped = false,
    previous = "",
    result = "";
  function newline() {
    return width ? "\n" + " ".repeat(depth * width) : "";
  }
  for (const ch of source) {
    if (quoted) {
      result += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') quoted = false;
      continue;
    }
    if (/\s/.test(ch)) continue;
    const closing = ch === "}" || ch === "]";
    if (closing) depth--;
    const opening = previous === "{" || previous === "[";
    if ((opening && !closing) || (!opening && closing) || previous === ",")
      result += newline();
    if (ch === "{" || ch === "[") depth++;
    if (depth > 256 || result.length > 4_000_000)
      throw new Error("深さ256階層または出力400万文字を超えています。");
    if (ch === '"') quoted = true;
    result += ch === ":" && width ? ": " : ch;
    previous = ch;
  }
  return result;
}

// ブラウザによって SyntaxError に位置が含まれないため、失敗時だけ先頭から解析する。
function diagnose(source: string): never {
  let i = 0;
  function fail(reason: string): never {
    const lines = source.slice(0, i).split(/\r\n?|\n/);
    throw new Error(
      "JSON構文エラー " +
        lines.length +
        "行 " +
        (lines.at(-1)!.length + 1) +
        "列：" +
        reason,
    );
  }
  function space() {
    while (/[ \n\r\t]/.test(source.charAt(i))) i++;
  }
  function take(char: string) {
    space();
    if (source[i] !== char) return false;
    i++;
    return true;
  }
  function string() {
    if (!take('"')) fail("キーはダブルクォートで囲んでください。");
    while (i < source.length) {
      if (source[i] === '"') {
        i++;
        return;
      }
      if (source.charCodeAt(i) < 32)
        fail("文字列内の改行や制御文字をエスケープしてください。");
      if (source[i] === "\\") {
        i++;
        if (source[i] === "u") {
          for (let n = 0; n < 4; n++)
            if (!/[0-9a-f]/i.test(source.charAt(++i)))
              fail("Unicodeエスケープには16進数4桁が必要です。");
        } else if (!/["\\/bfnrt]/.test(source.charAt(i)))
          fail("エスケープ文字を確認してください。");
      }
      i++;
    }
    fail("文字列を閉じてください。");
  }
  const scalar =
    /(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/y;
  function value(depth: number) {
    if (depth > 256) fail("入れ子が深すぎます。");
    space();
    const object = source[i] === "{";
    if (object || source[i] === "[") {
      i++;
      const end = object ? "}" : "]";
      if (take(end)) return;
      do {
        if (object) {
          string();
          if (!take(":")) fail("キーの後に : が必要です。");
        }
        value(depth + 1);
        if (take(end)) return;
      } while (take(","));
      fail("区切りの , または " + end + " が必要です。");
    }
    if (source[i] === '"') return string();
    scalar.lastIndex = i;
    if (!scalar.test(source)) fail("JSONの値を指定してください。");
    i = scalar.lastIndex;
  }
  value(0);
  space();
  fail("値の後に余分な文字があります。");
}
