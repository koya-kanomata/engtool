import { useState } from "react";
import { Link } from "react-router";
import type { Catalog } from "../services/catalog";
import { Icon } from "../components/Icon";
const detail: Record<string, string> = {
  network: "IPアドレス、サブネット、DNSなどの確認と計算",
  converter: "JSONの整形、文字列のエンコード、日時や進数の変換",
  security: "ハッシュ値の計算とパスワードの生成",
  linux: "ファイル権限の計算とcron式の設定",
  development: "テキストの差分比較と正規表現のテスト",
};
export function Directory({
  catalog,
  slug,
}: {
  catalog: Catalog;
  slug?: string;
}) {
  const [query, setQuery] = useState("");
  const q = query.toLowerCase().trim();
  const groups = catalog.categories
    .filter((c) => !slug || slug === c.slug)
    .map((c) => {
      const tools = catalog.tools.filter((t) => t.category === c.slug);
      const matches = (s: string) => s.toLowerCase().includes(q);
      const show = matches(c.name + c.slug + (detail[c.slug] ?? ""));
      return {
        c,
        show,
        tools: tools.filter(
          (t) => show || matches(t.name + t.description + t.slug),
        ),
      };
    })
    .filter((g) => g.show || g.tools.length);
  return (
    <>
      <label className="search">
        <Icon name="search" />
        <input
          type="search"
          aria-label="カテゴリ・ツールを検索"
          placeholder="カテゴリ名・キーワードで検索"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="summary" aria-live="polite">
        {q ? "検索結果" : "カテゴリ"} <b>{groups.length}</b>
      </div>
      {!groups.length && <p>一致するカテゴリやツールがありません。</p>}
      {groups.map(({ c, tools }) => (
        <section key={c.slug}>
          <div className="entry">
            <span className="tile">
              <Icon name={c.slug} />
            </span>
            <div>
              <h2>
                {slug ? (
                  c.name
                ) : (
                  <Link to={"/categories/" + c.slug}>{c.name}</Link>
                )}
              </h2>
              <p>{detail[c.slug]}</p>
            </div>
            {!tools.length && <span className="status">公開準備中</span>}
            {!slug && <Icon name="arrow" />}
          </div>
          {tools.map((t) => (
            <p key={t.slug}>
              <Link to={"/" + c.slug + "/" + t.slug}>{t.name}</Link>
              {t.description}
            </p>
          ))}
        </section>
      ))}
      {!catalog.tools.length && (
        <p className="notice">
          現在、ツールの公開準備を進めています。公開後、この一覧から利用できます。
        </p>
      )}
    </>
  );
}
