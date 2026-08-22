import { describe, expect, it } from "vitest";
import { buildAreaStats, type AreaStats, type SeriesBundle } from "../areaStats";
import { scoreOptions } from "./score";

const REGION = { code: "13112", name: "世田谷区" };

/** 平均的なエリア（空き家率・人口・地価がふつう）を作る */
function area(over: Partial<SeriesBundle> = {}): AreaStats {
  return buildAreaStats(REGION, {
    vacancyRate: [{ year: 2023, value: 11 }],
    vacantHomes: [{ year: 2023, value: 5000 }],
    population: [
      { year: 2020, value: 100000 },
      { year: 2025, value: 100000 },
    ],
    agingRate: [{ year: 2020, value: 25 }],
    landPrice: [{ year: 2024, value: 100000 }],
    ...over,
  });
}

describe("scoreOptions", () => {
  it("築古の木造戸建ては売却を勧める", () => {
    const s = scoreOptions(
      { built_years: 45, structure: "木造", property_type: "戸建て" },
      area(),
    );
    expect(s.recommendation).toBe("sell");
  });

  it("築浅の鉄筋コンクリート区分マンションは賃貸を勧める", () => {
    const s = scoreOptions(
      {
        built_years: 8,
        structure: "鉄筋コンクリート造",
        property_type: "マンション・区分",
        parking: "あり（1台）",
      },
      area(),
    );
    expect(s.recommendation).toBe("rent");
  });

  it("土地のみは売却に大きく振れる", () => {
    const s = scoreOptions({ property_type: "土地のみ" }, area());
    expect(s.recommendation).toBe("sell");
    expect(s.scores.sell).toBeGreaterThan(s.scores.rent);
  });

  it("詳細もオープンデータも無ければ保持（まず情報を集める）と判定する", () => {
    expect(scoreOptions({}, null).recommendation).toBe("hold");
  });

  it("空き家率が高いエリアほど賃貸スコアが下がる", () => {
    const high = scoreOptions({ built_years: 25 }, area({ vacancyRate: [{ year: 2023, value: 20 }] }));
    const low = scoreOptions({ built_years: 25 }, area({ vacancyRate: [{ year: 2023, value: 6 }] }));
    expect(high.scores.rent).toBeLessThan(low.scores.rent);
  });

  it("人口が減っているエリアは売却側に寄る", () => {
    const shrinking = scoreOptions(
      { built_years: 25 },
      area({ population: [{ year: 2020, value: 100000 }, { year: 2025, value: 90000 }] }),
    );
    const growing = scoreOptions(
      { built_years: 25 },
      area({ population: [{ year: 2020, value: 100000 }, { year: 2025, value: 105000 }] }),
    );
    expect(shrinking.scores.sell).toBeGreaterThan(growing.scores.sell);
    expect(shrinking.scores.rent).toBeLessThan(growing.scores.rent);
  });

  it("高齢化が進んだエリアは賃貸需要を低く見る", () => {
    const aged = scoreOptions({ built_years: 25 }, area({ agingRate: [{ year: 2020, value: 40 }] }));
    const young = scoreOptions({ built_years: 25 }, area({ agingRate: [{ year: 2020, value: 20 }] }));
    expect(aged.scores.rent).toBeLessThan(young.scores.rent);
  });

  it("地価が高いエリアほど売却スコアが上がる", () => {
    const high = scoreOptions({ built_years: 25 }, area({ landPrice: [{ year: 2024, value: 400000 }] }));
    const low = scoreOptions({ built_years: 25 }, area({ landPrice: [{ year: 2024, value: 20000 }] }));
    expect(high.scores.sell).toBeGreaterThan(low.scores.sell);
  });

  it("判定の根拠を文章で返し、統計の年を添える", () => {
    const s = scoreOptions({ built_years: 45, structure: "木造" }, area());
    expect(s.reasons.join("")).toContain("築");
    expect(s.reasons.join("")).toContain("2023年");
  });

  it("同じ入力なら必ず同じ判定になる", () => {
    const input = { built_years: 30, structure: "木造", tsubo: 40 };
    expect(scoreOptions(input, area())).toEqual(scoreOptions(input, area()));
  });

  it("老朽化した建物が、土地も売れない地域にあれば解体を勧める", () => {
    const s = scoreOptions(
      { built_years: 70, structure: "木造", property_type: "戸建て" },
      area({
        vacancyRate: [{ year: 2023, value: 22 }],
        landPrice: [{ year: 2024, value: 30000 }],
      }),
    );
    expect(s.recommendation).toBe("demolish");
  });

  it("同じ築70年でも、土地に値が付く地域なら売却を勧める", () => {
    const s = scoreOptions(
      { built_years: 70, structure: "木造", property_type: "戸建て" },
      area({
        vacancyRate: [{ year: 2023, value: 22 }],
        landPrice: [{ year: 2024, value: 300000 }],
      }),
    );
    expect(s.recommendation).toBe("sell");
  });

  it("人口が少なく地価も安い地域では譲渡スコアが上がる", () => {
    const tiny = scoreOptions(
      { built_years: 40 },
      area({
        population: [
          { year: 2020, value: 3000 },
          { year: 2025, value: 2500 },
        ],
        landPrice: [{ year: 2024, value: 20000 }],
        vacancyRate: [{ year: 2023, value: 25 }],
      }),
    );
    const city = scoreOptions({ built_years: 40 }, area());
    expect(tiny.scores.transfer).toBeGreaterThan(city.scores.transfer);
  });

  it("店舗・事務所は活用を勧める", () => {
    const s = scoreOptions(
      { built_years: 25, property_type: "店舗・事務所" },
      area(),
    );
    expect(s.recommendation).toBe("utilize");
  });

  it("空き家率が高く住宅需要が薄い地域では活用スコアが上がる", () => {
    const thin = scoreOptions(
      { built_years: 30, property_type: "戸建て" },
      area({ vacancyRate: [{ year: 2023, value: 20 }] }),
    );
    const normal = scoreOptions(
      { built_years: 30, property_type: "戸建て" },
      area(),
    );
    expect(thin.scores.utilize).toBeGreaterThan(normal.scores.utilize);
  });

  it("土地のみには活用スコアを付けない（建物がない）", () => {
    const s = scoreOptions({ property_type: "土地のみ" }, area());
    expect(s.scores.utilize).toBe(0);
  });

  it("6つの選択肢すべてにスコアを持つ", () => {
    const s = scoreOptions({ built_years: 40 }, area());
    expect(Object.keys(s.scores).sort()).toEqual(
      ["demolish", "hold", "rent", "sell", "transfer", "utilize"].sort(),
    );
  });
});
