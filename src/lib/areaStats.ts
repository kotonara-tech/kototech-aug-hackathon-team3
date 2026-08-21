import type { Observation, Region } from "./estat";

/** 統計ダッシュボードの系列コード。市区町村単位で取れるものを選んである */
export const INDICATOR_CODES = {
  /** 空き家率（住宅・土地統計調査） */
  vacancyRate: "0801010101000020040",
  /** 空き家数（住宅・土地統計調査） */
  vacantHomes: "0801010101000010040",
  /** 総人口（国勢調査・推計人口） */
  population: "0201010000000010000",
  /** 総人口に占める 65 歳以上の割合 */
  agingRate: "0201010010000020030",
  /** 標準価格（平均価格）（住宅地）＝地価公示。都道府県単位でのみ取れる */
  landPrice: "0703020000000010010",
} as const;

export type SeriesBundle = Record<keyof typeof INDICATOR_CODES, Observation[]>;

export type Indicator = {
  label: string;
  value: number;
  unit: string;
  year: number;
  /** 市区町村の値か、都道府県の値か */
  scope: "city" | "prefecture";
};

export type AreaStats = {
  region: Region;
  vacancyRate: Indicator | null;
  vacantHomes: Indicator | null;
  population: Indicator | null;
  populationChange: Indicator | null;
  agingRate: Indicator | null;
  landPrice: Indicator | null;
};

/** 最新年の値を Indicator にする */
function latest(
  series: Observation[],
  label: string,
  unit: string,
  scope: Indicator["scope"] = "city",
): Indicator | null {
  const newest = series.at(-1);
  return newest
    ? { label, value: newest.value, unit, year: newest.year, scope }
    : null;
}

/** 直近 2 時点から増減率（％）を出す */
function changeRate(series: Observation[]): Indicator | null {
  const newest = series.at(-1);
  const previous = series.at(-2);
  if (!newest || !previous || previous.value === 0) return null;

  return {
    label: `人口増減率（${previous.year}年→${newest.year}年）`,
    value: ((newest.value - previous.value) / previous.value) * 100,
    unit: "%",
    year: newest.year,
    scope: "city",
  };
}

/** 取得した時系列から、診断で使う指標を組み立てる */
export function buildAreaStats(
  region: Region,
  series: SeriesBundle,
): AreaStats {
  return {
    region,
    vacancyRate: latest(series.vacancyRate, "空き家率", "%"),
    vacantHomes: latest(series.vacantHomes, "空き家数", "戸"),
    population: latest(series.population, "総人口", "人"),
    populationChange: changeRate(series.population),
    agingRate: latest(series.agingRate, "高齢化率（65歳以上）", "%"),
    landPrice: latest(
      series.landPrice,
      "住宅地の公示地価（都道府県平均）",
      "円/㎡",
      "prefecture",
    ),
  };
}

/** 取得できた指標だけを表示順に並べる */
export function listIndicators(stats: AreaStats): Indicator[] {
  return [
    stats.vacancyRate,
    stats.vacantHomes,
    stats.population,
    stats.populationChange,
    stats.agingRate,
    stats.landPrice,
  ].filter((i): i is Indicator => i !== null);
}
