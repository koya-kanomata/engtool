import { read, save as savePreference } from "../../services/preferences";
import { useState } from "react";
import { Copy, Guide, useResult } from "../../components/Tool";
import { formatJson } from "./json";
import { encode, decode } from "./codec";
function save(text: string) {
  const href = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = href;
  link.download = "result.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
export function JsonPage() {
  return <Convert json />;
}
export function Base64Page() {
  return <Convert json={false} />;
}
function Convert({ json }: { json: boolean }) {
  const [input, set] = useState("");
  const [indent, width] = useState(() => read<number>("indent", 2));
  const [url, mode] = useState(false);
  const result = useResult<string>();
  function action(label: string, fn: () => string, primary = false) {
    return (
      <button
        className={primary ? "primary" : ""}
        onClick={() =>
          result.run(() => {
            if (input.length > 1000000)
              throw Error("入力は100万文字以内にしてください。");
            if (!input) throw Error("入力欄にテキストを入力してください。");
            return fn();
          })
        }
      >
        {label}
      </button>
    );
  }
  return (
    <>
      <div className="actions">
        {json ? (
          <label>
            インデント
            <select
              value={indent}
              onChange={(e) => {
                width(Number(e.target.value));
                savePreference("indent", Number(e.target.value));
                result.reset();
              }}
            >
              {[1, 2, 4, 8].map((n) => (
                <option key={n} value={n}>
                  {n} スペース
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            変換方式
            <select
              value={url ? "url" : "standard"}
              onChange={(e) => {
                mode(e.target.value === "url");
                result.reset();
              }}
            >
              <option value="standard">Base64</option>
              <option value="url">Base64URL</option>
            </select>
          </label>
        )}
        {json ? (
          <>
            {action("整形", () => formatJson(input, indent), true)}
            {action("圧縮", () => formatJson(input, 0))}
            {action("構文チェック", () => {
              formatJson(input, 0);
              return input;
            })}
          </>
        ) : (
          <>
            {action("エンコード", () => encode(input, url), true)}
            {action("デコード", () => decode(input, url))}
          </>
        )}
        <button
          onClick={() => {
            set("");
            result.reset();
          }}
        >
          クリア
        </button>
      </div>
      <div className="editors">
        <label>
          入力
          <textarea
            spellCheck={false}
            aria-label="入力"
            rows={13}
            placeholder={
              json
                ? '{"name":"Engineer Tools"}'
                : "UTF-8テキストまたはBase64文字列"
            }
            value={input}
            onChange={(e) => {
              set(e.target.value);
              result.reset();
            }}
          />
        </label>
        <label>
          結果
          <textarea
            aria-label="結果"
            readOnly
            spellCheck={false}
            rows={13}
            value={result.value ?? ""}
          />
        </label>
      </div>
      {result.message}
      {result.value !== undefined && (
        <div className="actions">
          <span role="status">{json ? "有効なJSONです" : "変換しました"}</span>
          <Copy text={result.value} />
          {json && (
            <button onClick={() => save(result.value!)}>JSONを保存</button>
          )}
        </div>
      )}
      <p className="notice">
        ブラウザ内で処理します。入力上限は100万文字です。
      </p>
      {json ? (
        <Guide example={`printf '%s' '{"a":1}' | jq .`}>
          JSONを入力し、整形・圧縮・構文チェックを選択します。文字列の中を除く空白のみを調整し、大きな整数やキーの順序を保持します。構文チェックでは元の入力を結果に表示します。
        </Guide>
      ) : (
        <Guide example="printf '%s' 'こんにちは' | base64">
          UTF-8テキストを変換します。Base64URLでは + と / を - と _
          に置き換え、末尾の = を省きます。Base64は暗号化ではありません。
        </Guide>
      )}
    </>
  );
}
