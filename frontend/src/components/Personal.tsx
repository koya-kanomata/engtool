import { useState } from "react";
import { Link } from "react-router";
import { historyList, read, save, send } from "../services/preferences";
import type { Tool } from "../services/catalog";
export function Personal({ tools, item }: { tools: Tool[]; item?: Tool }) {
  const [, update] = useState(0);
  const [failed, set] = useState(false);
  function change(key: string, value: unknown) {
    const ok = save(key, value);
    set(!ok);
    update((n) => n + 1);
    return ok;
  }
  const favorites = read<string[]>("favorites", []);
  const rows = historyList();
  function links(slugs: string[]) {
    return slugs
      .map((s) => tools.find((t) => t.slug === s))
      .map(
        (t) =>
          t && (
            <li key={t.slug}>
              <Link to={"/" + t.category + "/" + t.slug}>{t.name}</Link>
            </li>
          ),
      );
  }
  const starred = item && favorites.includes(item.slug);
  return (
    <div className="personal">
      {failed && <p role="alert">ブラウザの保存設定を確認してください。</p>}
      {item ? (
        <button
          aria-pressed={starred}
          onClick={() =>
            change(
              "favorites",
              starred
                ? favorites.filter((s) => s !== item.slug)
                : [item.slug, ...favorites],
            )
          }
        >
          {starred ? "★ お気に入り解除" : "☆ お気に入りに追加"}
        </button>
      ) : (
        <>
          {favorites.length > 0 && (
            <>
              <h2>お気に入り</h2>
              <ul>{links(favorites)}</ul>
            </>
          )}
          <details
            onToggle={(e) => {
              if (e.currentTarget.open) update((n) => n + 1);
            }}
          >
            <summary>履歴・プライバシー設定</summary>
            <fieldset>
              <legend>このブラウザの設定</legend>
              <label>
                <input
                  type="checkbox"
                  checked={read("stats", false)}
                  onChange={(e) => {
                    const on = e.target.checked;
                    if (change("stats", on))
                      send(
                        on
                          ? location.pathname === "/"
                            ? "home"
                            : "privacy"
                          : "forget",
                      );
                  }}
                />
                匿名利用統計に協力する
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={read("historyEnabled", false)}
                  onChange={(e) => {
                    const on = e.target.checked;
                    if (change("historyEnabled", on) && !on) {
                      change("history", []);
                      change("recent", []);
                    }
                  }}
                />
                最近のツールと検索履歴を端末に保存する
              </label>
            </fieldset>
            <p>
              検索履歴はDNS・WHOIS・CIDRのみ、30日間で最大50件。最近使ったツールは12件。保存をオフにすると両方を消去します。お気に入りとJSONの字下げ設定は端末に残ります。
            </p>
            <Link to="/privacy">データの取り扱い</Link>
            <h3>最近使ったツール</h3>
            <ul>{links(read("recent", []))}</ul>
            <h3>検索履歴</h3>
            <ul>
              {rows.map((r, i) => (
                <li key={i}>
                  {r.tool} · {r.label}{" "}
                  <button
                    onClick={() =>
                      change(
                        "history",
                        rows.filter((_, j) => i !== j),
                      )
                    }
                  >
                    削除
                  </button>
                </li>
              ))}
            </ul>
            <button
              onClick={() => {
                change("history", []);
                change("recent", []);
              }}
            >
              履歴をすべて削除
            </button>
          </details>
        </>
      )}
    </div>
  );
}
