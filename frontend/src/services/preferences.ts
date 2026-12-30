export function read<T>(key: string, defaultValue: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("et." + key) ?? "null") ?? defaultValue
    );
  } catch {
    return defaultValue;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem("et." + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export type Entry = { tool: string; label: string; time: number };
export function historyList() {
  const raw = read<Entry[]>("history", []);
  const rows = raw
    .filter((x) => x.time > Date.now() - 30 * 86400000)
    .slice(0, 50);
  if (rows.length !== raw.length) save("history", rows);
  return rows;
}
function remember(key: string, value: string) {
  save(
    key,
    [value, ...read<string[]>(key, []).filter((v) => v !== value)].slice(0, 12),
  );
}
let queue = Promise.resolve();
export function send(
  page: string,
  tool?: string,
  success?: boolean,
  duration?: number,
) {
  if (page !== "forget" && !read("stats", false)) return;
  queue = queue
    .then(async () => {
      if (page !== "forget" && !read("stats", false)) return;
      await fetch("/api/v1/statistics", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-ET-Event": "1" },
        body: JSON.stringify({ page, tool, success, duration }),
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      });
    })
    .catch(() => {});
}
export function execution(tool = location.pathname.split("/").pop()!) {
  const start = performance.now();
  return (success: boolean, label?: string) => {
    if (success && read("historyEnabled", false)) {
      if (label && ["cidr", "dns-lookup", "whois"].includes(tool))
        save(
          "history",
          [{ tool, label, time: Date.now() }, ...historyList()].slice(0, 50),
        );
      remember("recent", tool);
    }
    send(
      "run",
      tool,
      success,
      Math.min(3600000, Math.round(performance.now() - start)),
    );
  };
}
