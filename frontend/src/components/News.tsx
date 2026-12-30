import { useEffect, useState } from "react";
type Notice = { id: number; title: string; content: string };
export function News() {
  const [rows, set] = useState<Notice[]>([]);
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort("timeout"), 8000);
    fetch("/api/v1/announcements", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (Array.isArray(data))
          set(
            data.filter(
              (x) =>
                typeof x.title === "string" && typeof x.content === "string",
            ),
          );
      })
      .catch(() => {
        if (controller.signal.reason !== "cleanup") fail(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort("cleanup");
    };
  }, [attempt]);
  if (failed)
    return (
      <p role="status">
        お知らせを取得できませんでした。
        <button
          onClick={() => {
            fail(false);
            retry(attempt + 1);
          }}
        >
          お知らせを再読み込み
        </button>
      </p>
    );
  return rows.length ? (
    <section>
      <h2>お知らせ</h2>
      {rows.map((n) => (
        <details key={n.id}>
          <summary>{n.title}</summary>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {n.content}
          </p>
        </details>
      ))}
    </section>
  ) : null;
}
