export function encode(value: string, url: boolean) {
  const bytes = new TextEncoder().encode(value);
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const result = btoa(raw);
  return url
    ? result.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
    : result;
}
export function decode(value: string, url: boolean) {
  const text = value.replace(/[ \r\n\t]/g, "");
  const pattern = url ? /^[A-Za-z0-9_-]*={0,2}$/ : /^[A-Za-z0-9+/]*={0,2}$/;
  if (
    !text ||
    !pattern.test(text) ||
    text.length % 4 === 1 ||
    (text.includes("=") && text.length % 4 !== 0)
  )
    throw new Error("文字種、長さ、末尾の = と変換方式を確認してください。");
  const raw = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  if (
    btoa(raw).replace(/=+$/, "") !==
    text.replaceAll("-", "+").replaceAll("_", "/").replace(/=+$/, "")
  )
    throw new Error("末尾のビットが正しいBase64形式ではありません。");
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } catch {
    throw new Error("デコード結果は有効なUTF-8テキストではありません。");
  }
}
