import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DataSourceStatus } from "@/lib/types";
import { DataSourceBadge } from "./DataSourceBadge";

const OK: DataSourceStatus = {
  available: true,
  source: "統計ダッシュボード（総務省統計局・利用登録不要の公開API）",
  region: { code: "13112", name: "世田谷区" },
  indicators: [
    { label: "空き家率", display: "10.88%", year: 2023, scope: "city" },
    { label: "総人口", display: "956,608人", year: 2025, scope: "city" },
    {
      label: "住宅地の公示地価（都道府県平均）",
      display: "430,600円/㎡",
      year: 2024,
      scope: "prefecture",
    },
  ],
  note: null,
};

const NG: DataSourceStatus = {
  available: false,
  source: "統計ダッシュボード（総務省統計局・利用登録不要の公開API）",
  region: null,
  indicators: [],
  note: "市区町村名を照合できませんでした。",
};

describe("DataSourceBadge", () => {
  it("診断前（status が null）は何も表示しない", () => {
    const { container } = render(<DataSourceBadge status={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("取得できたときは取得済みと分かる表示になる", () => {
    render(<DataSourceBadge status={OK} />);
    const badge = screen.getByTestId("data-source");
    expect(badge).toHaveTextContent("取得できました");
    expect(badge).toHaveAttribute("data-available", "true");
  });

  it("照合できた市区町村名と地域コードを出す", () => {
    render(<DataSourceBadge status={OK} />);
    expect(screen.getByTestId("data-source")).toHaveTextContent("世田谷区");
    expect(screen.getByTestId("data-source")).toHaveTextContent("13112");
  });

  it("取得できた指標の件数を出す", () => {
    render(<DataSourceBadge status={OK} />);
    expect(screen.getByTestId("data-source")).toHaveTextContent("3件");
  });

  it("指標を値と年つきで並べる", () => {
    render(<DataSourceBadge status={OK} />);
    const rows = screen.getAllByTestId("data-source-indicator");
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("空き家率");
    expect(rows[0]).toHaveTextContent("10.88%");
    expect(rows[0]).toHaveTextContent("2023");
  });

  it("都道府県単位の指標にはその旨を添える", () => {
    render(<DataSourceBadge status={OK} />);
    const rows = screen.getAllByTestId("data-source-indicator");
    expect(rows[2]).toHaveTextContent("都道府県");
    expect(rows[0]).not.toHaveTextContent("都道府県");
  });

  it("出典を表示する", () => {
    render(<DataSourceBadge status={OK} />);
    expect(screen.getByTestId("data-source")).toHaveTextContent(
      "統計ダッシュボード",
    );
  });

  it("取得できなかったときは未取得と理由を出す", () => {
    render(<DataSourceBadge status={NG} />);
    const badge = screen.getByTestId("data-source");
    expect(badge).toHaveAttribute("data-available", "false");
    expect(badge).toHaveTextContent("取得できませんでした");
    expect(badge).toHaveTextContent("市区町村名を照合できませんでした。");
  });

  it("取得できなかったときは指標行を出さない", () => {
    render(<DataSourceBadge status={NG} />);
    expect(screen.queryAllByTestId("data-source-indicator")).toHaveLength(0);
  });
});
