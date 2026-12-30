import { execution } from "../../services/preferences";
import { useEffect, useState } from "react";
import { Copy, Results, Guide } from "../../components/Tool";
type Info = {
  address: string;
  version: string;
  global: boolean;
  hostname: string | null;
  userAgent: string | null;
};
export function MyIp() {
  const [info, set] = useState<Info>();
  const [failed, fail] = useState(false);
  const [count, retry] = useState(0);
  useEffect(() => {
    const done = execution("my-ip");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort("timeout"), 8000);
    fetch("/api/v1/network/my-ip", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((value) => {
        set(value);
        done(true);
      })
      .catch(() => {
        if (controller.signal.reason !== "cleanup") {
          fail(true);
          done(false);
        }
      })
      .finally(() => clearTimeout(timer));
    return () => {
      controller.abort("cleanup");
      clearTimeout(timer);
    };
  }, [count]);
  return (
    <>
      {failed ? (
        <p role="alert">接続情報を取得できませんでした。</p>
      ) : !info ? (
        <p role="status">確認中…</p>
      ) : (
        <>
          <p>
            {info.global
              ? "接続元グローバルIPアドレス"
              : "ローカル接続です。表示はサーバーから見える接続元で、グローバルIPは確認できません。"}
          </p>
          <div className="actions">
            <strong className="ip">{info.address}</strong>
            <Copy text={info.address} label="IPをコピー" />
          </div>
          <Results
            title="接続情報"
            rows={[
              ["IPバージョン", info.version],
              [
                "ホスト名（逆引き）",
                info.global
                  ? (info.hostname ?? "取得できませんでした")
                  : "対象外",
              ],
              ["User-Agent", info.userAgent ?? "未送信"],
            ]}
          />
          {info.global && (
            <p>
              <a
                target="_blank"
                rel="noreferrer"
                href={
                  "https://stat.ripe.net/resource/" +
                  encodeURIComponent(info.address)
                }
              >
                所属組織を調べる（RIPEstat にIPを送信）↗
              </a>
            </p>
          )}
        </>
      )}
      <button
        disabled={!info && !failed}
        onClick={() => {
          set(undefined);
          fail(false);
          retry(count + 1);
        }}
      >
        再確認
      </button>
      <Guide example="dig -x 192.0.2.1">
        ページを開くと今回の接続に使われたIPv4またはIPv6を表示します。VPNやプロキシ経由では出口側のIPになります。逆引きはDNSのPTRレコードを確認するため、未登録の場合はホスト名が表示されません。
      </Guide>
    </>
  );
}
