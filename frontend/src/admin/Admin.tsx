import { useState, useEffect, type FormEvent } from "react";
import "./admin.css";

type Row = Record<string, string | number>;
type News = {
  id: number;
  title: string;
  content: string;
  is_published: boolean;
};
type Dashboard = {
  days: number;
  tools: { id: number; name: string; is_published: boolean }[];
  categories: { id: number; name: string; display_order: number }[];
  news: News[];
  totals: Record<string, number>;
  users: Record<string, number>;
  usage: Row[];
  day: Row[];
  week: Row[];
  month: Row[];
  hour: Row[];
};
const root = "/api/v1/admin/";
const tabs = ["利用統計", "ツール", "カテゴリ", "お知らせ", "保存期間"];
async function request(path: string, body?: URLSearchParams | object) {
  const options: RequestInit = {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  };
  if (body) {
    const csrf = await fetch(root + "csrf", options);
    if (!csrf.ok) throw Error();
    const { token } = await csrf.json();
    options.method = "POST";
    const form = body instanceof URLSearchParams;
    options.headers = {
      "X-CSRF-TOKEN": token,
      "Content-Type": form
        ? "application/x-www-form-urlencoded"
        : "application/json",
    };
    options.body = form ? body : JSON.stringify(body);
  }
  const response = await fetch(root + path, options);
  if (!response.ok) throw response.status;
  return response.status === 204 ? null : response.json();
}
function Table({
  rows,
  columns,
}: {
  rows: Row[];
  columns: Record<string, string>;
}) {
  return rows.length ? (
    <div className="scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {Object.values(columns).map((v) => (
              <th key={v}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {Object.keys(columns).map((k) => (
                <td key={k}>{row[k]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>まだ記録がありません。</p>
  );
}
function Stats({ data: d }: { data: Dashboard }) {
  const [unit, set] = useState<"day" | "week" | "month" | "hour">("day");
  const u = d.users;
  const percent = (n: number) =>
    u.total ? ((n * 100) / u.total).toFixed(1) + "%" : "—";
  return (
    <>
      <p>
        集計は日本時間。匿名利用者は統計に同意したブラウザ単位の概算で、実人数ではありません。
      </p>
      <dl>
        {Object.entries({
          views: "総閲覧数",
          runs: "総実行数",
          dau: "DAU・本日",
          wau: "WAU・7日",
          mau: "MAU・30日",
        }).map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{d.totals[key].toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      <h3>直近30日</h3>
      <p>
        新規 {percent(u.fresh)}　継続 {percent(u.total - u.fresh)}　リピート{" "}
        {percent(u.repeaters)}
      </p>
      <small>
        新規は期間中に初めて識別したブラウザ、リピートは2日以上利用したブラウザです。保存期間が短い場合は残存データのみで集計します。
      </small>
      <h3>アクセス推移</h3>
      <select
        aria-label="集計単位"
        value={unit}
        onChange={(e) => set(e.target.value as typeof unit)}
      >
        <option value="day">日別</option>
        <option value="week">週別（月曜始まり）</option>
        <option value="month">月別</option>
        <option value="hour">時間帯別</option>
      </select>
      <Table
        rows={d[unit]}
        columns={{
          period: unit === "hour" ? "時" : "開始日",
          views: "閲覧",
          runs: "実行",
        }}
      />
      <h3>ツール別実績</h3>
      <p>処理時間の単位はミリ秒です。</p>
      <Table
        rows={d.usage}
        columns={{
          name: "ツール",
          runs: "実行",
          users: "利用者",
          errors: "エラー率 %",
          average: "平均",
          p95: "P95",
          p99: "P99",
        }}
      />
    </>
  );
}
export default function Admin() {
  const [data, show] = useState<Dashboard | null>(null);
  const [tab, select] = useState(0);
  const [busy, set] = useState(true);
  const [message, say] = useState("");
  const [version, refresh] = useState(0);
  useEffect(() => {
    document.title = "管理者画面";
    let active = true;
    request("dashboard")
      .then((d) => {
        if (active) show(d);
      })
      .catch((code) => {
        if (active && code !== 401)
          say("接続に失敗しました。再読み込みしてください。");
      })
      .finally(() => {
        if (active) set(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!data) return;
    const timer = setTimeout(() => {
      show(null);
      say("再ログインしてください。");
    }, 1200000);
    return () => clearTimeout(timer);
  }, [data]);
  async function act(path: string, body?: object) {
    set(true);
    say("");
    try {
      if (body) await request(path, body);
      if (path === "logout") {
        show(null);
        select(0);
        return;
      }
      show(await request("dashboard"));
      refresh((n) => n + 1);
      if (body && path !== "login") say("保存しました。");
    } catch (code) {
      if (code === 401 || code === 403) show(null);
      say(
        code === 429
          ? "試行回数の上限です。1分後に再試行してください。"
          : code === 401 && path === "login"
            ? "ログインできませんでした。"
            : code === 401 || code === 403
              ? "再ログインしてください。"
              : "処理を確認できませんでした。再読み込みしてください。",
      );
    } finally {
      set(false);
    }
  }
  function submit(fn: (f: FormData) => void) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      fn(new FormData(e.currentTarget));
    };
  }
  function editor(n?: News) {
    return (
      <form
        key={n?.id ?? "new"}
        onSubmit={submit((f) =>
          act("news", {
            id: n?.id,
            title: f.get("title"),
            content: f.get("content"),
            published: f.has("published"),
          }),
        )}
      >
        <label>
          タイトル
          <input
            name="title"
            required
            maxLength={120}
            defaultValue={n?.title}
          />
        </label>
        <label>
          本文
          <textarea
            required
            name="content"
            maxLength={5000}
            defaultValue={n?.content}
          />
        </label>
        <label>
          <input
            type="checkbox"
            name="published"
            defaultChecked={n?.is_published}
          />{" "}
          公開する
        </label>
        <button>{n ? "更新" : "登録"}</button>
        {n && (
          <button
            type="button"
            onClick={() => {
              if (confirm("このお知らせを削除しますか？"))
                act("remove", { id: n.id });
            }}
          >
            削除
          </button>
        )}
      </form>
    );
  }
  return (
    <main className="admin">
      <a href="/">公開サイトへ</a>
      <h1>サイト管理</h1>
      {message && <p role="status">{message}</p>}
      {busy && <p>通信中…</p>}
      <fieldset disabled={busy}>
        {!data ? (
          <form
            onSubmit={submit((f) =>
              act(
                "login",
                new URLSearchParams({
                  username: String(f.get("username")),
                  password: String(f.get("password")),
                }),
              ),
            )}
          >
            <label>
              管理者名
              <input name="username" required autoComplete="username" />
            </label>
            <label>
              パスワード
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            <button className="primary">ログイン</button>
          </form>
        ) : (
          <>
            <div className="actions">
              <button onClick={() => act("dashboard")}>再読み込み</button>
              <button onClick={() => act("logout", {})}>ログアウト</button>
            </div>
            <nav>
              {tabs.map((label, i) => (
                <button
                  key={label}
                  aria-pressed={tab === i}
                  onClick={() => {
                    select(i);
                    say("");
                  }}
                >
                  {label}
                </button>
              ))}
            </nav>
            <h2>{tabs[tab]}</h2>
            <section key={version}>
              {tab === 0 && <Stats data={data} />}
              {tab === 1 &&
                data.tools.map((t) => (
                  <div className="line" key={t.id}>
                    {t.name}
                    <button
                      onClick={() => {
                        const verb = t.is_published ? "非公開" : "公開";
                        if (confirm(t.name + "を" + verb + "にしますか？"))
                          act("tool", { id: t.id, published: !t.is_published });
                      }}
                    >
                      {t.is_published ? "非公開にする" : "公開する"}
                    </button>
                  </div>
                ))}
              {tab === 2 &&
                data.categories.map((c) => (
                  <form
                    key={c.id}
                    onSubmit={submit((f) =>
                      act("category", {
                        id: c.id,
                        title: f.get("title"),
                        number: Number(f.get("order")),
                      }),
                    )}
                  >
                    <label>
                      カテゴリ名
                      <input
                        name="title"
                        maxLength={100}
                        required
                        defaultValue={c.name}
                      />
                    </label>
                    <label>
                      表示順
                      <input
                        type="number"
                        min="0"
                        name="order"
                        required
                        defaultValue={c.display_order}
                      />
                    </label>
                    <button>保存</button>
                  </form>
                ))}
              {tab === 3 && (
                <>
                  <h3>新規登録</h3>
                  {editor()}
                  {data.news.map((n) => (
                    <details key={n.id}>
                      <summary>
                        {n.is_published ? "公開" : "下書き"} · {n.title}
                      </summary>
                      {editor(n)}
                    </details>
                  ))}
                </>
              )}
              {tab === 4 && (
                <form
                  onSubmit={submit((f) => {
                    const number = Number(f.get("days"));
                    if (
                      number >= data.days ||
                      confirm(
                        "次の定期処理で期限を超えた統計と未使用の匿名IDが削除されます。短縮しますか？",
                      )
                    )
                      act("retention", { number });
                  })}
                >
                  <label>
                    匿名統計の保存日数
                    <input
                      type="number"
                      min="1"
                      max="3650"
                      name="days"
                      required
                      defaultValue={data.days}
                    />
                  </label>
                  <p>
                    毎日午前3時15分（日本時間）に期限を過ぎた記録を削除します。Cookie期限は変わりません。
                  </p>
                  <button>変更を保存</button>
                </form>
              )}
            </section>
          </>
        )}
      </fieldset>
    </main>
  );
}
