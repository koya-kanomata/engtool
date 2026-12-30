import { useState } from "react";
import { Results, Guide, useResult } from "../../components/Tool";
import { overlaps } from "./ipv4";
export function Overlap() {
  const [input, set] = useState("");
  const result = useResult<ReturnType<typeof overlaps>>();
  return (
    <>
      <label>
        IPv4アドレス・CIDR（1行1件、最大100件）
        <textarea
          rows={6}
          placeholder={"192.168.1.1/24\n192.168.1.128/25\n192.168.2.1"}
          maxLength={10000}
          value={input}
          onChange={(e) => {
            set(e.target.value);
            result.reset();
          }}
        />
      </label>
      <div className="actions">
        <button
          className="primary"
          onClick={() => result.run(() => overlaps(input))}
        >
          重複を確認
        </button>
        <button
          onClick={() => {
            set("");
            result.reset();
          }}
        >
          クリア
        </button>
      </div>
      {result.message}
      {result.value && (
        <>
          <p role="status">重複 {result.value.pairs.length} 組</p>
          {result.value.pairs.length > 0 && (
            <Results rows={result.value.pairs} title="重複・包含関係" />
          )}
          <Results rows={result.value.normalized} title="正規化した範囲" />
        </>
      )}
      <Guide example="ipcalc 192.168.1.128/25">
        空行は無視し、単独のIPv4は /32
        として扱います。ホスト部を0にそろえ、範囲の最初と最後を比較します。CIDR同士で重複する場合は同一または一方が他方を含みます。
      </Guide>
    </>
  );
}
