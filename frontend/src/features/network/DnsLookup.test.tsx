// @vitest-environment jsdom
import { it, expect, afterEach, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DnsLookup } from "./DnsLookup";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("検索結果とTTLを表示し、逆引きに切り替えると結果を消す", async () => {
  const request = vi
    .fn()
    .mockResolvedValue(
      Response.json([
        { type: "A", name: "example.com", ttl: 60, value: "192.0.2.1" },
      ]),
    );
  vi.stubGlobal("fetch", request);
  render(<DnsLookup />);
  fireEvent.change(screen.getByLabelText("ドメイン名"), {
    target: { value: "example.com" },
  });
  fireEvent.click(screen.getByText("検索"));
  expect(await screen.findByText("192.0.2.1")).toBeTruthy();
  expect(screen.getByText(/TTL 60秒/)).toBeTruthy();
  expect(request).toHaveBeenCalledWith(
    "/api/v1/network/dns-lookup",
    expect.objectContaining({
      headers: { "X-DNS-Name": "example.com", "X-DNS-Type": "A" },
    }),
  );
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "PTR" } });
  expect(screen.queryByText("192.0.2.1")).toBeNull();
});
