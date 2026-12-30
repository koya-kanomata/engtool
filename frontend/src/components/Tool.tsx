import { execution } from "../services/preferences";
import { useState, type ReactNode } from "react";
export function Copy({
  text,
  label = "コピー",
}: {
  text: string;
  label?: string;
}) {
  const [status, set] = useState("");
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("コピー済み");
        } catch {
          set("手動で選択してください");
        }
        setTimeout(() => set(""), 2000);
      }}
      aria-live="polite"
    >
      {status || label}
    </button>
  );
}
export function Results({
  rows,
  title = "結果",
}: {
  rows: [string, string][];
  title?: string;
}) {
  return (
    <div className="results">
      <div className="actions">
        <h2>{title}</h2>
        <Copy
          label="全コピー"
          text={rows.map((x) => x.join("\t")).join("\n")}
        />
      </div>
      <table aria-label={title}>
        <tbody>
          {rows.map(([name, value], i) => (
            <tr key={i}>
              <th scope="row">{name}</th>
              <td>
                <code>{value}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Guide({
  children,
  example,
}: {
  children: ReactNode;
  example: string;
}) {
  return (
    <div className="guide">
      <h2>使い方と仕組み</h2>
      <p>{children}</p>
      <h3>コマンド例</h3>
      <pre>{example}</pre>
    </div>
  );
}
export function useResult<T>() {
  const [value, set] = useState<T>();
  const [error, fail] = useState("");
  function reset() {
    set(undefined);
    fail("");
  }
  function run(fn: () => T, label?: string) {
    reset();
    const done = execution();
    try {
      set(fn());
      done(true, label);
    } catch (e) {
      done(false);
      fail((e as Error).message);
    }
  }
  return {
    value,
    run,
    reset,
    message: error ? <p role="alert">{error}</p> : null,
  };
}
