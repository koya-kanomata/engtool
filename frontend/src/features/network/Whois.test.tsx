// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { summary, Whois } from "./Whois";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("IP割り当てと組織を表示", () => {
  const rows = summary({
    source: "RDAP",
    raw: JSON.stringify({
      startAddress: "192.0.2.0",
      endAddress: "192.0.2.255",
      entities: [{ vcardArray: ["vcard", [["org", {}, "text", "Example"]]] }],
    }),
  });
  expect(rows).toContainEqual(["IP割り当て", "192.0.2.0 〜 192.0.2.255"]);
  expect(rows).toContainEqual(["組織・登録者", "Example"]);
});
it("平文送信の同意を別のドメインに引き継がない", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 422 })),
  );
  render(<Whois />);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "example.jp" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.change(input, { target: { value: "other.jp" } });
  expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(
    false,
  );
  fireEvent.click(screen.getByText("検索"));
  expect(await screen.findByRole("alert")).toBeTruthy();
});
