import { describe, expect, it } from "vitest";
import { buildAreaStats, type AreaStats } from "../areaStats";
import { ADVICE_SECTIONS } from "../sections";
import type { AdviceRequest } from "../types";
import { buildReport } from "./report";

const REQUEST: AdviceRequest = {
  prefecture: "東京都",
  city: "世田谷区",
  detail: { tsubo: 40, built_years: 45, structure: "木造", property_type: "戸建て" },
};

const AREA: AreaStats = buildAreaStats(
  { code: "13112", name: "世田谷区" },
  {
    vacancyRate: [{ year: 2023, value: 10.88 }],
    vacantHomes: [{ year: 2023, value: 58850 }],
    population: [
      { year: 2020, value: 943664 },
      { year: 2025, value: 956608 },
    ],
    agingRate: [{ year: 2020, value: 20.27 }],
    landPrice: [{ year: 2024, value: 430600 }],
  },
);

describe("buildReport", () => {
  it("8セクションすべてに本文が入る", () => {
    const report = buildReport(REQUEST, AREA);
    for (const section of ADVICE_SECTIONS) {
      expect(report.sections[section.id]).toBeTruthy();
    }
  });

  it("推奨アクションを返す", () => {
    expect(buildReport(REQUEST, AREA).recommendation).toBe("sell");
  });

  it("相場セクションに取得した指標と出典を書く", () => {
    const market = buildReport(REQUEST, AREA).sections.market;
    expect(market).toContain("10.88");
    expect(market).toContain("空き家率");
    expect(market).toContain("統計ダッシュボード");
    expect(market).toContain("世田谷区");
  });

  it("都道府県単位の指標にはその旨を添える", () => {
    expect(buildReport(REQUEST, AREA).sections.market).toContain("都道府県");
  });

  it("データが無いときは数値を書かず未取得だと明記する", () => {
    const market = buildReport(REQUEST, null).sections.market;
    expect(market).toContain("取得できません");
    expect(market).not.toMatch(/[0-9]+\s*万円/);
  });

  it("地価と坪数から土地の参考価格を出す", () => {
    const sell = buildReport(REQUEST, AREA).sections.sell;
    // 40坪 = 132.23㎡ × 430,600円/㎡ ≒ 5,694万円
    expect(sell).toContain("5,694");
    expect(sell).toContain("都道府県平均");
  });

  it("坪数を入力済みならデータが無くても坪数の入力は促さない", () => {
    const sell = buildReport(REQUEST, null).sections.sell;
    expect(sell).not.toContain("坪数を入力");
  });

  it("坪数もデータも無ければ坪数の入力を促す", () => {
    const sell = buildReport(
      { ...REQUEST, detail: { built_years: 45 } },
      null,
    ).sections.sell;
    expect(sell).toContain("坪数を入力");
  });

  it("総合診断に判定根拠が含まれる", () => {
    const summary = buildReport(REQUEST, AREA).sections.summary;
    expect(summary).toContain("売却");
    expect(summary).toContain("築45年");
  });

  it("次のアクションは推奨に応じて変わる", () => {
    const sell = buildReport(REQUEST, AREA).sections.next;
    const rent = buildReport(
      {
        ...REQUEST,
        detail: {
          built_years: 5,
          structure: "鉄筋コンクリート造",
          property_type: "マンション・区分",
        },
      },
      AREA,
    ).sections.next;
    expect(sell).not.toBe(rent);
  });

  it("リスクセクションは築古で特定空家に触れる", () => {
    expect(buildReport(REQUEST, AREA).sections.risk).toContain("特定空家");
  });

  it("取得状況をレポートに含める", () => {
    const ok = buildReport(REQUEST, AREA).dataSource;
    expect(ok.available).toBe(true);
    expect(ok.region).toEqual({ code: "13112", name: "世田谷区" });
    expect(ok.indicators).toHaveLength(6);
    expect(ok.indicators[0]).toMatchObject({ label: "空き家率", year: 2023 });
    expect(ok.source).toContain("統計ダッシュボード");
  });

  it("取得できなかったときは available が false で理由が入る", () => {
    const ng = buildReport(REQUEST, null).dataSource;
    expect(ng.available).toBe(false);
    expect(ng.indicators).toEqual([]);
    expect(ng.note).toBeTruthy();
  });

  it("割り切れない割合は小数2桁までに丸めて表示する", () => {
    const { indicators } = buildReport(REQUEST, AREA).dataSource;
    const change = indicators.find((i) => i.label.startsWith("人口増減率"));
    // (956608 - 943664) / 943664 = 1.371674663863409…%
    expect(change?.display).toBe("1.37%");
  });

  it("指標の値は単位付きの表示用文字列にする", () => {
    const { indicators } = buildReport(REQUEST, AREA).dataSource;
    const vacancy = indicators.find((i) => i.label === "空き家率");
    expect(vacancy?.display).toBe("10.88%");
    const homes = indicators.find((i) => i.label === "空き家数");
    expect(homes?.display).toBe("58,850戸");
  });
});
