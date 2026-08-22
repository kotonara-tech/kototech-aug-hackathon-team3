import { describe, expect, it } from "vitest";
import { buildAreaStats, type AreaStats } from "../areaStats";
import {
  suggestUtilizations,
  UTILIZATIONS,
  type Utilization,
} from "./utilization";

function area(over: Partial<Parameters<typeof buildAreaStats>[1]> = {}): AreaStats {
  return buildAreaStats(
    { code: "29207", name: "五條市" },
    {
      vacancyRate: [{ year: 2023, value: 14 }],
      vacantHomes: [{ year: 2023, value: 4000 }],
      population: [
        { year: 2020, value: 100000 },
        { year: 2025, value: 98000 },
      ],
      agingRate: [{ year: 2020, value: 30 }],
      landPrice: [{ year: 2024, value: 100000 }],
      ...over,
    },
  );
}

describe("UTILIZATIONS（活用の具体案カタログ）", () => {
  it("具体的な用途が並んでいる", () => {
    expect(UTILIZATIONS.length).toBeGreaterThanOrEqual(8);
    const names = UTILIZATIONS.map((u) => u.name);
    expect(names).toContain("古民家宿・農泊");
    expect(names).toContain("店舗・カフェ・工房として貸す");
  });

  it("どの案も、必要な手続き・初期費用・収入・注意点を持つ", () => {
    for (const u of UTILIZATIONS) {
      expect(u.permits.length, u.name).toBeGreaterThan(0);
      expect(u.initialCost, u.name).toBeTruthy();
      expect(u.revenue, u.name).toBeTruthy();
      expect(u.caution, u.name).toBeTruthy();
    }
  });

  it("id が重複しない", () => {
    const ids = UTILIZATIONS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("suggestUtilizations", () => {
  const names = (list: Utilization[]) => list.map((u) => u.name);

  it("入力が何も無くても、まず試せる案を返す", () => {
    const found = suggestUtilizations({}, null);
    expect(found.length).toBeGreaterThan(0);
  });

  it("返す件数を絞る（読み切れる数にする）", () => {
    expect(suggestUtilizations({}, null).length).toBeLessThanOrEqual(4);
  });

  it("築古の広い木造戸建てには古民家宿を挙げる", () => {
    const found = suggestUtilizations(
      { built_years: 60, tsubo: 60, structure: "木造", property_type: "戸建て" },
      area(),
    );
    expect(names(found)).toContain("古民家宿・農泊");
  });

  it("築浅の区分マンションに古民家宿は挙げない", () => {
    const found = suggestUtilizations(
      { built_years: 5, tsubo: 20, property_type: "マンション・区分" },
      area(),
    );
    expect(names(found)).not.toContain("古民家宿・農泊");
  });

  it("店舗・事務所には用途をそのまま活かす案を優先する", () => {
    const found = suggestUtilizations({ property_type: "店舗・事務所" }, area());
    expect(names(found)).toContain("店舗・カフェ・工房として貸す");
  });

  it("高齢化が進んだ地域では地域の交流拠点を挙げる", () => {
    const found = suggestUtilizations(
      { built_years: 40, tsubo: 40 },
      area({ agingRate: [{ year: 2020, value: 42 }] }),
    );
    expect(names(found)).toContain("地域の交流拠点・居場所づくり");
  });

  it("人口が多い都市部では民泊を挙げる", () => {
    const found = suggestUtilizations(
      { built_years: 20, tsubo: 30, property_type: "戸建て" },
      area({ population: [{ year: 2025, value: 300000 }] }),
    );
    expect(names(found)).toContain("民泊（住宅宿泊事業）");
  });

  it("建物が傷んでいても使える案（保管・置場）は残す", () => {
    const found = suggestUtilizations({ built_years: 70 }, area());
    expect(names(found).length).toBeGreaterThan(0);
  });

  it("同じ入力なら必ず同じ並びを返す", () => {
    const input = { built_years: 45, tsubo: 50, structure: "木造" };
    expect(suggestUtilizations(input, area())).toEqual(
      suggestUtilizations(input, area()),
    );
  });

  it("土地のみには建物を使う案を返さない", () => {
    expect(suggestUtilizations({ property_type: "土地のみ" }, area())).toEqual(
      [],
    );
  });
});
