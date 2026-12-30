import { execution } from "../../services/preferences";
import { useEffect, useState } from "react";
import { Guide, Results } from "../../components/Tool";

export function HttpHeaders() {
  const [attempt, retry] = useState(0);
  const [rows, show] = useState<[string, string][] | null>();
  useEffect(() => {
    const done = execution("http-headers");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let active = true;
    fetch("/api/v1/network/http-headers", {
      credentials: "omit",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data: Record<string, string> = await response.json();
        if (active) {
          show(Object.entries(data));
          done(true);
        }
      })
      .catch(() => {
        if (active) {
          show(null);
          done(false);
        }
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  return (
    <>
      <p>
        この確認用リクエストでサーバーが受信した項目のうち、公開対象のヘッダーだけを表示します。
      </p>
      {rows === undefined ? (
        <p role="status">確認中…</p>
      ) : rows === null ? (
        <p role="alert">ヘッダーを取得できませんでした。</p>
      ) : rows.length ? (
        <Results title="リクエストヘッダー" rows={rows} />
      ) : (
        <p role="status">表示できるヘッダーがありません。</p>
      )}
      <button
        disabled={rows === undefined}
        onClick={() => {
          show(undefined);
          retry(attempt + 1);
        }}
      >
        再確認
      </button>
      <Guide example="curl -v https://example.com/">
        User-Agent はブラウザの種類、Accept-Language
        は希望する言語を示します。ページの読み込み時と確認用の通信では値が異なる場合があります。Cookieや認証情報は表示しません。
      </Guide>
    </>
  );
}
