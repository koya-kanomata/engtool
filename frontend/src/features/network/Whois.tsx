import { execution } from "../../services/preferences";
import { useState, type FormEvent } from "react";
import { Results, Copy, Guide } from "../../components/Tool";

type Row = [string, string];
type Result = { source: string; raw: string };
type Registration = {
  name?: string;
  handle?: string;
  ldhName?: string;
  country?: string;
  startAddress?: string;
  endAddress?: string;
  startAutnum?: number;
  endAutnum?: number;
  entities?: { roles?: string[]; vcardArray?: [string, unknown[][]] }[];
  events?: { eventAction: string; eventDate: string }[];
};

export function summary({ source, raw }: Result): Row[] {
  const rows: Row[] = [["照会先", source]];
  if (!source.startsWith("RDAP")) return rows;
  const data: Registration = JSON.parse(raw);
  function add(label: string, value: unknown) {
    if (typeof value === "string" && value) rows.push([label, value]);
  }
  add("登録名", data.ldhName ?? data.name);
  add("識別子", data.handle);
  add("国・地域", data.country);
  if (data.startAddress && data.endAddress)
    add("IP割り当て", data.startAddress + " 〜 " + data.endAddress);
  if (data.startAutnum != null && data.endAutnum != null)
    add("ASN", "AS" + data.startAutnum + " 〜 AS" + data.endAutnum);
  for (const entity of data.entities ?? []) {
    const card = entity.vcardArray?.[1];
    if (!Array.isArray(card)) continue;
    const org = card.find((v) => v[0] === "org")?.[3];
    const registrar = entity.roles?.includes("registrar");
    if (registrar || entity.roles?.includes("registrant") || org)
      add(
        registrar ? "レジストラ" : "組織・登録者",
        Array.isArray(org)
          ? org.join(" ")
          : (org ?? card.find((v) => v[0] === "fn")?.[3]),
      );
  }
  for (const event of data.events ?? []) {
    const label = new Map([
      ["registration", "登録日"],
      ["expiration", "有効期限"],
      ["last changed", "更新日"],
    ]).get(event.eventAction);
    if (label) add(label, event.eventDate);
  }
  return rows;
}

export function Whois() {
  const [name, setName] = useState("");
  const [allow, setAllow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [result, show] = useState<{ rows: Row[]; raw: string }>();
  const jp = /\.jp\.?$/i.test(name.trim());
  function clear() {
    fail("");
    show(undefined);
  }
  async function search(e: FormEvent) {
    e.preventDefault();
    clear();
    if (!/^[a-zA-Z0-9.:-]+$/.test(name.trim()))
      return fail(
        "半角で入力してください。国際化ドメインはPunycodeで指定します。",
      );
    setBusy(true);
    const done = execution("whois");
    let ok = false;
    try {
      const response = await fetch("/api/v1/network/whois", {
        headers: {
          "X-Registry-Query": name.trim(),
          "X-Allow-Whois": String(jp && allow),
        },
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(12000),
      });
      const errors: Record<number, string> = {
        400: "公開IP、登録ドメイン名、またはASNを確認してください。",
        404: "登録情報が見つかりません。",
        422: "対応する問い合わせ先がありません。",
        429: "しばらく待ってから再検索してください。",
      };
      if (!response.ok)
        return fail(
          errors[response.status] ?? "登録機関から回答を取得できませんでした。",
        );
      const data: Result = await response.json();
      show({ rows: summary(data), raw: data.raw });
      ok = true;
    } catch {
      fail("検索に失敗しました。時間をおいて再試行してください。");
    } finally {
      done(ok, name.trim());
      setBusy(false);
    }
  }
  return (
    <>
      <p>
        検索内容を対応する登録機関に送信します。公開情報だけを入力してください。
      </p>
      <form onSubmit={search}>
        <label>
          IPアドレス・ドメイン名・ASN
          <input
            disabled={busy}
            required
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="example.com / AS13335"
            maxLength={254}
            value={name}
            onChange={(e) => {
              clear();
              setAllow(false);
              setName(e.target.value);
            }}
          />
        </label>
        {jp && (
          <label>
            <input
              type="checkbox"
              disabled={busy}
              checked={allow}
              onChange={(e) => {
                clear();
                setAllow(e.target.checked);
              }}
            />
            RDAPの登録先がない場合はJPRSのWHOISに平文で送信する
          </label>
        )}
        <button disabled={busy}>{busy ? "検索中…" : "検索"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <Results rows={result.rows} />
          <details open={result.rows.length === 1}>
            <summary>生レスポンス</summary>
            <Copy text={result.raw} label="生レスポンスをコピー" />
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
              {result.raw}
            </pre>
          </details>
        </>
      )}
      <Guide example="whois example.com">
        IPv4・IPv6、登録ドメイン、AS番号から割り当てや登録情報を調べます。登録機関によっては一部の項目が非公開です。生レスポンスの共有前に個人情報が含まれていないか確認してください。
      </Guide>
    </>
  );
}
