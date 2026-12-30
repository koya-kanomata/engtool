// @vitest-environment jsdom
import { it, expect, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { Directory } from "./Directory";
afterEach(cleanup);
const catalog = {
  categories: [{ name: "ネットワーク", slug: "network" }],
  tools: [],
};
it("未公開カテゴリにツールリンクを作らない", () => {
  render(
    <MemoryRouter>
      <Directory catalog={catalog} />
    </MemoryRouter>,
  );
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByText("公開準備中")).toBeTruthy();
});
it("キーワードを大文字小文字を区別せずに検索", () => {
  render(
    <MemoryRouter>
      <Directory catalog={catalog} />
    </MemoryRouter>,
  );
  const field = screen.getByRole("searchbox");
  fireEvent.change(field, { target: { value: "dns" } });
  expect(screen.getByText("ネットワーク")).toBeTruthy();
  fireEvent.change(field, { target: { value: "zzz" } });
  expect(screen.queryByRole("link")).toBeNull();
});
