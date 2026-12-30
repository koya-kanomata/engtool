import { useState } from "react";
import { Results, Guide, useResult } from "../../components/Tool";
import { subnet, type Rows } from "./ipv4";
export function Cidr() {
  const [ip, setIp] = useState("192.168.10.100");
  const [bits, setBits] = useState("24");
  const result = useResult<Rows>();
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          result.run(
            () => subnet(ip.trim() + "/" + bits),
            ip.trim() + "/" + bits,
          );
        }}
      >
        <div className="actions">
          <label>
            IPv4アドレス
            <input
              value={ip}
              placeholder="192.168.10.100"
              maxLength={32}
              onChange={(e) => {
                setIp(e.target.value);
                result.reset();
              }}
            />
          </label>
          <label>
            プレフィックス長
            <select
              value={bits}
              onChange={(e) => {
                setBits(e.target.value);
                result.reset();
              }}
            >
              {Array.from({ length: 33 }, (_, i) => (
                <option key={i} value={i}>
                  /{i}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          <button className="primary">計算する</button>
          <button
            type="button"
            onClick={() => {
              setIp("");
              setBits("24");
              result.reset();
            }}
          >
            クリア
          </button>
        </div>
      </form>
      {result.message}
      {result.value && (
        <>
          <Results rows={result.value} title="計算結果" />
          <p role="status">
            {bits === "31"
              ? "RFC 3021 のポイントツーポイントリンクでは両端の2アドレスを利用できます。"
              : bits === "32"
                ? "単一ホストを表し、利用可能なアドレスは1個です。"
                : "ネットワークとブロードキャストの2個を除く理論値です。予約範囲の除外は行いません。"}
          </p>
        </>
      )}
      <Guide example="ipcalc 192.168.10.100/24">
        IPv4とプレフィックス長を指定して計算します。先頭から指定したビット数がネットワーク部、残りがホスト部です。総数は2の（32
        − プレフィックス長）乗です。
      </Guide>
    </>
  );
}
