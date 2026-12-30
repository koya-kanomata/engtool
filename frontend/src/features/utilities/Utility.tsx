import { useState, useEffect, useRef, type FormEvent } from "react";
import { Copy } from "../../components/Tool";
import { mode } from "./calculate";
import { execution } from "../../services/preferences";

function Permission() {
  const [value, set] = useState("755");
  let bits = 0;
  try {
    bits = mode(value).n;
  } catch {
    bits = 0;
  }
  return (
    <>
      <label>
        8進数または記号（例 rwxr-xr-x）
        <input
          name="input"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {["所有者", "グループ", "その他", "特殊"].map((group, i) => (
        <fieldset key={group}>
          <legend>{group}</legend>
          {(i === 3
            ? ["setuid", "setgid", "sticky"]
            : ["読取", "書込", "実行"]
          ).map((label, j) => {
            const mask = 1 << ((i === 3 ? 11 : 8 - i * 3) - j);
            return (
              <label key={label}>
                <input
                  type="checkbox"
                  checked={!!(bits & mask)}
                  onChange={() =>
                    set((bits ^ mask).toString(8).padStart(3, "0"))
                  }
                />
                {label}
              </label>
            );
          })}
        </fieldset>
      ))}
    </>
  );
}
function Cron() {
  const [value, set] = useState("0 9 * * 1-5");
  const fields = value.trim().split(/\s+/);
  return (
    <>
      <label>
        cron式（数字・*・,・-・/）
        <input
          name="input"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className="actions">
        {["分", "時", "日", "月", "曜日"].map((x, i) => (
          <label key={x}>
            {x}
            <input
              size={4}
              value={fields[i] ?? "*"}
              onChange={(e) => {
                fields[i] = e.target.value || "*";
                set(fields.join(" "));
              }}
            />
          </label>
        ))}
      </div>
      <label>
        時間帯
        <select name="zone">
          {["Asia/Tokyo", "UTC", "America/New_York", "Europe/London"].map(
            (z) => (
              <option key={z}>{z}</option>
            ),
          )}
        </select>
      </label>
    </>
  );
}
function Inputs({ tool }: { tool: string }) {
  const text = (label: string, name = "input") => (
    <label>
      {label}
      <textarea rows={5} maxLength={100000} name={name} spellCheck={false} />
    </label>
  );
  switch (tool) {
    case "chmod":
      return <Permission />;
    case "cron":
      return <Cron />;
    case "url":
      return (
        <>
          <label>
            処理
            <select name="action">
              <option value="encode">エンコード</option>
              <option value="decode">デコード</option>
            </select>
          </label>
          {text("入力（UTF-8）")}
        </>
      );
    case "timestamp":
      return (
        <>
          <button
            type="button"
            onClick={(e) => {
              const f = e.currentTarget.form!;
              const unit = (f.elements.namedItem("unit") as HTMLSelectElement)
                .value;
              const el = f.elements.namedItem("input") as HTMLInputElement;
              el.value = String(
                Math.floor(Date.now() / (unit === "ms" ? 1 : 1000)),
              );
              el.dispatchEvent(new Event("input", { bubbles: true }));
            }}
          >
            現在時刻をUNIX欄に入力
          </button>
          <label>
            変換方向
            <select name="action">
              <option value="unix">UNIX → 日時</option>
              <option value="date">日時 → UNIX</option>
            </select>
          </label>
          <label>
            単位
            <select name="unit">
              <option value="sec">秒</option>
              <option value="ms">ミリ秒</option>
            </select>
          </label>
          <label>
            時間帯
            <select name="zone">
              <option>JST</option>
              <option>UTC</option>
            </select>
          </label>
          <label>
            UNIX時間
            <input name="input" defaultValue={Math.floor(Date.now() / 1000)} />
          </label>
          <label>
            日時
            <input type="datetime-local" name="date" step="0.001" />
          </label>
        </>
      );
    case "number-base":
      return (
        <>
          <label>
            入力の進数
            <select name="base">
              {[10, 2, 8, 16].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            整数
            <input name="input" maxLength={4096} required />
          </label>
        </>
      );
    case "password-generator":
      return (
        <>
          <label>
            文字数（4〜256）
            <input
              type="number"
              min={4}
              max={256}
              name="size"
              defaultValue={20}
            />
          </label>
          <label>
            生成数（1〜50）
            <input
              type="number"
              min={1}
              max={50}
              name="count"
              defaultValue={1}
            />
          </label>
          <fieldset>
            <legend>文字種を1つ以上選択</legend>
            {["大文字", "小文字", "数字", "記号"].map((x, i) => (
              <label key={x}>
                <input name={"g" + i} type="checkbox" defaultChecked />
                {x}
              </label>
            ))}
          </fieldset>
          <label>
            <input type="checkbox" name="exclude" />
            紛らわしい文字（Il1O0o）を除く
          </label>
        </>
      );
    case "hash":
      return (
        <>
          <p>
            MD5・SHA-1は安全性が低く、パスワード保存や改ざん防止には使えません。
          </p>
          {text("テキスト")}
          <label>
            ファイル（選択時は優先、最大32 MiB）
            <input name="file" type="file" />
          </label>
        </>
      );
    case "diff":
      return (
        <>
          {text("変更前")}
          {text("変更後", "other")}
          <label>
            <input type="checkbox" name="ignore" />
            空白を無視
          </label>
          <p>削除は −、追加は ＋、変更はその組で表示します。</p>
        </>
      );
    case "regex":
      return (
        <>
          <label>
            JavaScript正規表現（区切りの / は不要）
            <input name="input" maxLength={2000} required />
          </label>
          <label>
            フラグ
            <input name="flags" defaultValue="g" />
          </label>
          {text("テスト対象", "other")}
          <p>開始位置、一致全体、キャプチャの順で表示します。</p>
        </>
      );
  }
}
function Utility({ tool }: { tool: string }) {
  const [result, show] = useState<string>();
  const [error, fail] = useState("");
  const [busy, set] = useState(false);
  const worker = useRef<Worker | null>(null);
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  function clear() {
    show(undefined);
    fail("");
  }
  function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clear();
    const data = new FormData(e.currentTarget);
    const file = data.get("file") as File | null;
    data.delete("file");
    const done = execution(tool);
    if (file && file.size > 33554432) {
      fail("32 MiB以内で指定してください");
      done(false);
      return;
    }
    set(true);
    const finish = (message: { text?: string; error?: string }) => {
      if (worker.current !== w) return;
      clearTimeout(timer);
      w.terminate();
      worker.current = null;
      set(false);
      show(message.text);
      fail(message.error ?? "");
      done(!message.error);
    };
    const w = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    const timer = setTimeout(
      () => finish({ error: "時間制限に達しました。入力を短くしてください。" }),
      tool === "hash" ? 15000 : 3000,
    );
    w.onerror = () => finish({ error: "処理を開始できませんでした。" });
    w.onmessage = (e) => finish(e.data);
    w.postMessage({
      tool,
      fields: Object.fromEntries(data),
      file: file?.name ? file : null,
    });
  }
  return (
    <div className="utility">
      <p>入力と結果はこのブラウザ内だけで処理します。</p>
      <form autoComplete="off" onSubmit={run} onChange={clear} onInput={clear}>
        <fieldset disabled={busy}>
          <Inputs tool={tool} />
          <button className="primary">{busy ? "処理中…" : "実行"}</button>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {result !== undefined && (
        <section className="results">
          <div className="actions">
            <h2>結果</h2>
            <Copy text={result} />
            <button onClick={clear}>結果を消す</button>
          </div>
          <pre>
            {tool === "diff"
              ? result.split("\n").map((line, i) => (
                  <span
                    key={i}
                    className={
                      line.startsWith("+")
                        ? "added"
                        : line.startsWith("-")
                          ? "removed"
                          : ""
                    }
                  >
                    {line + "\n"}
                  </span>
                ))
              : result}
          </pre>
        </section>
      )}
    </div>
  );
}
export const utilities = [
  "url",
  "timestamp",
  "number-base",
  "hash",
  "password-generator",
  "chmod",
  "cron",
  "diff",
  "regex",
].map((tool) => [tool, () => <Utility key={tool} tool={tool} />] as const);
