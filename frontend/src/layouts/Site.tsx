import { News } from "../components/News";
import { Personal } from "../components/Personal";
import { send } from "../services/preferences";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, matchPath } from "react-router";
import { screens, siteName } from "../app/config";
import { Icon } from "../components/Icon";
import { Directory } from "../pages/Directory";
import { loadCatalog, type Catalog } from "../services/catalog";
import styles from "./Site.module.css";
export function Site() {
  const { pathname } = useLocation();
  const [catalog, setCatalog] = useState<Catalog>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort("timeout"), 8000);
    loadCatalog(controller.signal)
      .then((data) =>
        setCatalog({
          ...data,
          tools: data.tools.filter((t) => screens.has(t.slug)),
        }),
      )
      .catch(() => {
        if (controller.signal.reason !== "cleanup") setFailed(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort("cleanup");
    };
  }, [attempt]);
  const slug = matchPath("/categories/:slug", pathname)?.params.slug;
  const category = catalog?.categories.find((c) => c.slug === slug);
  const item = catalog?.tools.find(
    (t) => pathname === "/" + t.category + "/" + t.slug,
  );
  const Screen = item && screens.get(item.slug);
  const home = pathname === "/";
  const info = pathname === "/about" || pathname === "/privacy";
  const title = home
    ? "ツール一覧"
    : pathname === "/about"
      ? "サイトについて"
      : pathname === "/privacy"
        ? "プライバシーポリシー"
        : (category?.name ??
          item?.name ??
          (!catalog && !failed
            ? "読み込み中"
            : failed
              ? "接続エラー"
              : "ページが見つかりません"));
  useEffect(() => {
    document.title = title + " | " + siteName;
    document
      .querySelector("meta[name=description]")
      ?.setAttribute("content", item?.description ?? siteName + " の" + title);
  }, [title, item]);
  useEffect(() => {
    if (!catalog) return;
    const page = item
      ? "tool"
      : home
        ? "home"
        : category
          ? "category"
          : info
            ? pathname.slice(1)
            : null;
    if (page) send(page, item?.slug);
  }, [catalog, item, home, category, info, pathname]);
  const about = (
    <>
      <h2>このサイトの目的</h2>
      <p>
        {siteName}{" "}
        は、インフラ運用や開発で使う計算・変換・確認作業のためのサイトです。各カテゴリで準備が整ったツールから公開します。
      </p>
    </>
  );
  const privacy = (
    <>
      <h2>現在のデータの取り扱い</h2>
      <p>
        一覧の検索はブラウザ内で行います。検索語の送信や保存は行いません。匿名統計は任意です。有効時はブラウザ識別Cookieを使用し、ページ種別、ツール、日時、処理時間、成否を記録します。保存期間とCookie期限は標準90日です。設定をオフにすると送信を止め、Cookieの削除を要求します。記録済み統計は期限後に順次削除します。
      </p>
      <h2>外部サービスへの問い合わせ</h2>
      <p>
        CIDRは履歴を有効にすると端末に保存します。DNS・WHOISの検索条件はサーバー経由で公開DNS・登録機関に送ります。入力内容を統計には含めません。IP確認では接続元とUser-Agentをサーバーで処理します。公開環境ではグローバルIPの逆引きにCloudflare
        DNSを利用します。所属組織リンクを開くとRIPEstatへIPが送信されます。
      </p>
    </>
  );
  return (
    <>
      <header>
        <div className={styles.bar}>
          <Link className="brand" to="/">
            <span aria-hidden="true">&gt;_</span>
            {siteName}
          </Link>
          <nav>
            <NavLink to="/" end>
              ツール一覧
            </NavLink>
            <NavLink to="/about">サイトについて</NavLink>
          </nav>
        </div>
      </header>
      <div className="shell">
        <nav className="crumb" aria-label="パンくず">
          <Link to="/">ホーム</Link>
          <Icon name="arrow" />
          {item && (
            <>
              <Link to={"/categories/" + item.category}>
                {
                  catalog?.categories.find((c) => c.slug === item.category)
                    ?.name
                }
              </Link>
              <Icon name="arrow" />
            </>
          )}
          {title}
        </nav>
        <div className="body">
          <aside>
            <h2>カテゴリ</h2>
            <NavLink end to="/">
              <Icon name="all" />
              すべてのツール
            </NavLink>
            {catalog?.categories.map((c) => (
              <div key={c.slug}>
                <NavLink to={"/categories/" + c.slug}>
                  <Icon name={c.slug} />
                  {c.name}
                </NavLink>
                {catalog.tools
                  .filter((t) => t.category === c.slug)
                  .map((t) => (
                    <NavLink
                      className="sub"
                      key={t.slug}
                      to={"/" + c.slug + "/" + t.slug}
                    >
                      {t.name}
                    </NavLink>
                  ))}
              </div>
            ))}
          </aside>
          <main>
            <h1>{title}</h1>
            {home && <News />}
            {catalog && (home || pathname === "/privacy" || item) && (
              <Personal key={pathname} tools={catalog.tools} item={item} />
            )}
            {info ? (
              pathname === "/about" ? (
                about
              ) : (
                privacy
              )
            ) : failed ? (
              <div role="alert">
                一覧を取得できませんでした。{" "}
                <button
                  onClick={() => {
                    setFailed(false);
                    retry(attempt + 1);
                  }}
                >
                  再試行
                </button>
              </div>
            ) : !catalog ? (
              <p role="status">読み込み中…</p>
            ) : home || category ? (
              <Directory key={pathname} catalog={catalog} slug={slug} />
            ) : Screen ? (
              <Screen />
            ) : (
              <Link to="/">ツール一覧に戻る</Link>
            )}
          </main>
        </div>
      </div>
      <footer>
        <div>
          <Link to="/about">サイトについて</Link>
          <Link to="/privacy">プライバシーポリシー</Link>
          <small>© {siteName}</small>
        </div>
      </footer>
    </>
  );
}
