import { describe, expect, it } from "vitest";
import { buildAreaStats, listIndicators, type SeriesBundle } from "./areaStats";

const REGION = { code: "13112", name: "世田谷区" };

const EMPTY: SeriesBundle = {
  vacancyRate: [],
  vacantHomes: [],
  population: [],
  agingRate: [],
  landPrice: [],
};

describe("buildAreaStats", () => {
  it("各指標の最新年の値を採る", () => {
    const stats = buildAreaStats(REGION, {
      ...EMPTY,
      vacancyRate: [
        { year: 2018, value: 9.64 },
        { year: 2023, value: 10.88 },
      ],
    });
    expect(stats.vacancyRate).toMatchObject({ value: 10.88, year: 2023 });
  });

  it("総人口の直近2時点から増減率を計算する", () => {
    const stats = buildAreaStats(REGION, {
      ...EMPTY,
      population: [
        { year: 2015, value: 900000 },
        { year: 2020, value: 940000 },
        { year: 2025, value: 950000 },
      ],
    });
    // (950000 - 940000) / 940000 = 約 +1.06%
    expect(stats.populationChange?.value).toBeCloseTo(1.06, 1);
    expect(stats.populationChange?.label).toContain("2020");
    expect(stats.populationChange?.label).toContain("2025");
  });

  it("人口が1時点しかなければ増減率は出さない", () => {
    const stats = buildAreaStats(REGION, {
      ...EMPTY,
      population: [{ year: 2025, value: 950000 }],
    });
    expect(stats.population).not.toBeNull();
    expect(stats.populationChange).toBeNull();
  });

  it("地価は都道府県の値であることを明示する", () => {
    const stats = buildAreaStats(REGION, {
      ...EMPTY,
      landPrice: [{ year: 2024, value: 430600 }],
    });
    expect(stats.landPrice?.scope).toBe("prefecture");
    expect(stats.vacancyRate).toBeNull();
  });

  it("市区町村の指標は scope が city", () => {
    const stats = buildAreaStats(REGION, {
      ...EMPTY,
      vacancyRate: [{ year: 2023, value: 10.88 }],
    });
    expect(stats.vacancyRate?.scope).toBe("city");
  });

  it("何も取れなければ全項目 null になる", () => {
    const stats = buildAreaStats(REGION, EMPTY);
    expect(listIndicators(stats)).toEqual([]);
  });
});

describe("listIndicators", () => {
  it("取得できた指標だけを決まった順で並べる", () => {
    const stats = buildAreaStats(REGION, {
      vacancyRate: [{ year: 2023, value: 10.88 }],
      vacantHomes: [{ year: 2023, value: 58850 }],
      population: [
        { year: 2020, value: 943664 },
        { year: 2025, value: 956608 },
      ],
      agingRate: [{ year: 2020, value: 20.27 }],
      landPrice: [{ year: 2024, value: 430600 }],
    });
    const labels = listIndicators(stats).map((i) => i.label);
    expect(labels[0]).toContain("空き家率");
    expect(labels).toHaveLength(6);
  });

  it("単位が付く", () => {
    const stats = buildAreaStats(REGION, {
      ...EMPTY,
      vacantHomes: [{ year: 2023, value: 58850 }],
    });
    expect(listIndicators(stats)[0].unit).toBe("戸");
  });
});
