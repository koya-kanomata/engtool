import { md5, sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha384, sha512 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { CronExpressionParser } from "cron-parser";
import { diffArrays } from "diff";

export type Fields = Record<string, string>;
function check(ok: unknown): asserts ok {
  if (!ok) throw Error();
}
function pick(n: number) {
  const a = new Uint32Array(1);
  do {
    crypto.getRandomValues(a);
  } while (a[0] >= 2 ** 32 - (2 ** 32 % n));
  return a[0] % n;
}
function passwords(f: Fields) {
  const sets = [
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    "abcdefghijklmnopqrstuvwxyz",
    "0123456789",
    "!#$%&*+-=?@_",
  ]
    .filter((_, i) => f["g" + i])
    .map((s) => (f.exclude ? s.replace(/[Il1O0o]/g, "") : s));
  const size = +f.size,
    count = +f.count;
  check(
    sets.length &&
      Number.isInteger(size) &&
      size >= 4 &&
      size <= 256 &&
      Number.isInteger(count) &&
      count >= 1 &&
      count <= 50,
  );
  const pool = sets.join("");
  return Array.from({ length: count }, () => {
    const a = sets.map((s) => s[pick(s.length)]);
    while (a.length < size) a.push(pool[pick(pool.length)]);
    for (let i = size - 1; i > 0; i--) {
      const j = pick(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.join("");
  }).join("\n");
}
export function mode(s: string) {
  let n = 0;
  if (/^[0-7]{3,4}$/.test(s)) n = parseInt(s, 8);
  else {
    check(/^([r-][w-][xsS-]){2}[r-][w-][xtT-]$/.test(s));
    for (let i = 0; i < 9; i++) {
      if (/[rwxst]/.test(s[i])) n |= 256 >> i;
      if (/[stST]/.test(s[i])) n |= 2048 >> Math.floor(i / 3);
    }
  }
  const symbolic = [..."rwx".repeat(3)]
    .map((c, i) => {
      const on = n & (256 >> i);
      if (i % 3 === 2 && n & (2048 >> Math.floor(i / 3)))
        return (on ? "sst" : "SST")[Math.floor(i / 3)];
      return on ? c : "-";
    })
    .join("");
  return { n, symbolic };
}
export function calculate(tool: string, f: Fields, file?: ArrayBuffer) {
  const s = f.input ?? "";
  switch (tool) {
    case "url":
      return f.action === "encode"
        ? encodeURIComponent(s)
        : decodeURIComponent(s);
    case "number-base": {
      const v = s.trim().toLowerCase();
      check(/^-?[0-9a-f]+$/.test(v) && v.length <= 4096);
      let n = 0n;
      for (const c of v.replace(/^-/, "")) {
        const d = parseInt(c, 16);
        check(d < +f.base);
        n = n * BigInt(f.base) + BigInt(d);
      }
      if (v.startsWith("-")) n = -n;
      return [2, 8, 10, 16].map((b) => b + "進数  " + n.toString(b)).join("\n");
    }
    case "timestamp": {
      const factor = f.unit === "ms" ? 1 : 1000;
      const offset = f.zone === "JST" ? 9 * 3600000 : 0;
      if (f.action === "date") {
        check(/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?$/.test(f.date));
        const t = Date.parse(f.date + "Z") - offset;
        check(
          Number.isFinite(t) &&
            new Date(t + offset).toISOString().startsWith(f.date),
        );
        return String(Math.floor(t / factor));
      }
      check(/^-?\d+$/.test(s));
      return new Date(Number(s) * factor + offset)
        .toISOString()
        .replace("T", " ")
        .replace("Z", " " + f.zone);
    }
    case "hash": {
      const bytes = file ? new Uint8Array(file) : new TextEncoder().encode(s);
      return Object.entries({
        MD5: md5,
        "SHA-1": sha1,
        "SHA-256": sha256,
        "SHA-384": sha384,
        "SHA-512": sha512,
      })
        .map(([name, hash]) => name + "  " + bytesToHex(hash(bytes)))
        .join("\n");
    }
    case "password-generator":
      return passwords(f);
    case "chmod": {
      const { n, symbolic } = mode(s);
      return symbolic + "\nchmod " + n.toString(8).padStart(3, "0") + " FILE";
    }
    case "cron": {
      const fields = s.trim().split(/\s+/);
      check(fields.length === 5 && fields.every((x) => /^[0-9*,/-]+$/.test(x)));
      const next = CronExpressionParser.parse(s.trim(), { tz: f.zone })
        .next()
        .toDate();
      return (
        s +
        "\n" +
        fields
          .map(
            (x, i) =>
              ["分", "時", "日", "月", "曜日"][i] +
              "：" +
              (x === "*" ? "毎回" : x.replace(/^\*\/(\d+)$/, "$1ごと")),
          )
          .join("　") +
        "\n曜日は0・7が日曜。日と曜日を両方限定するとどちらかに一致した日に実行。\n次回 " +
        next.toLocaleString("ja-JP", { timeZone: f.zone }) +
        " " +
        f.zone
      );
    }
    case "diff": {
      const lines = (x: string) => x.split(/\r?\n/);
      const groups = diffArrays(lines(s), lines(f.other), {
        timeout: 1000,
        comparator: (a, b) =>
          f.ignore ? a.replace(/\s/g, "") === b.replace(/\s/g, "") : a === b,
      });
      check(groups);
      return groups
        .flatMap((g) =>
          g.value.map((x) => (g.added ? "+ " : g.removed ? "- " : "  ") + x),
        )
        .join("\n");
    }
    case "regex": {
      check(s.length <= 2000 && f.other.length <= 100000);
      const re = new RegExp(s, f.flags);
      const rows = [];
      for (const m of f.other.matchAll(
        re.global ? re : new RegExp(s, f.flags + "g"),
      )) {
        rows.push(
          "位置 " +
            m.index +
            "  " +
            JSON.stringify([...m]) +
            (m.groups ? " " + JSON.stringify(m.groups) : ""),
        );
        if (!re.global) break;
        if (
          rows.length >= 500 ||
          rows.reduce((n, x) => n + x.length, 0) > 250000
        ) {
          rows.push("表示上限に達しました");
          break;
        }
      }
      return rows.join("\n") || "一致なし";
    }
    default:
      throw Error();
  }
}
