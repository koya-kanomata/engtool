import { execution } from "../../services/preferences";
import { useState, type FormEvent } from "react";
import { Guide, Results } from "../../components/Tool";

type Answer = { name: string; type: string; ttl: number; value: string };
const types = [
  "A",
  "AAAA",
  "CNAME",
  "MX",
  "NS",
  "TXT",
  "SOA",
  "PTR",
  "CAA",
  "SRV",
];

export function DnsLookup() {
  const [type, setType] = useState("A");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [answers, show] = useState<Answer[]>();
  function clear() {
    fail("");
    show(undefined);
  }
  async function search(event: FormEvent) {
    event.preventDefault();
    clear();
    if (!/^[a-zA-Z0-9_.:-]+$/.test(name.trim())) {
      fail("半角で入力してください。国際化ドメインはPunycodeで指定します。");
      return;
    }
    setBusy(true);
    const done = execution("dns-lookup");
    let ok = false;
    try {
      const response = await fetch("/api/v1/network/dns-lookup", {
        headers: { "X-DNS-Name": name.trim(), "X-DNS-Type": type },
        credentials: "omit",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 400)
        fail(
          "公開ドメイン名、またはPTRの場合はグローバルIPを指定してください。",
        );
      else if (response.status === 429)
        fail("しばらく待ってから再検索してください。");
      else if (!response.ok) throw Error();
      else {
        show(await response.json());
        ok = true;
      }
    } catch {
      fail("DNS検索に失敗しました。時間をおいて再試行してください。");
    } finally {
      done(ok, type + " " + name.trim());
      setBusy(false);
    }
  }
  return (
    <>
      <p>
        入力内容をCloudflareの公開DNSに送信します。社内のホスト名などは入力しないでください。
      </p>
      <form onSubmit={search}>
        <label>
          レコードの種類
          <select
            disabled={busy}
            value={type}
            onChange={(e) => {
              clear();
              setType(e.target.value);
            }}
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t === "PTR" ? "PTR（逆引き）" : t}
              </option>
            ))}
          </select>
        </label>
        <label>
          {type === "PTR" ? "グローバルIP（IPv4・IPv6）" : "ドメイン名"}
          <input
            required
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="none"
            maxLength={254}
            value={name}
            placeholder={type === "PTR" ? "1.1.1.1" : "example.com"}
            onChange={(e) => {
              clear();
              setName(e.target.value);
            }}
          />
        </label>
        <button disabled={busy}>{busy ? "検索中…" : "検索"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {answers &&
        (answers.length ? (
          <Results
            rows={answers.map((a) => [
              a.type +
                " · " +
                a.name +
                " (TTL " +
                (a.ttl < 0 ? "不明" : a.ttl + "秒") +
                ")",
              a.value,
            ])}
          />
        ) : (
          <p role="status">該当するレコードはありません。</p>
        ))}
      <Guide
        example={type === "PTR" ? "dig -x 1.1.1.1" : "dig example.com " + type}
      >
        AはIPv4、AAAAはIPv6を調べます。IPからホスト名を調べるにはPTRを選びます。TTLは回答をキャッシュできる残り時間です。
      </Guide>
    </>
  );
}
