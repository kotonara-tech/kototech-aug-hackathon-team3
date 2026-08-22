import { describe, expect, it } from "vitest";
import { buildAreaStats, type AreaStats } from "../areaStats";
import { ADVICE_SECTIONS } from "../sections";
import type { AdviceRequest } from "../types";
import { JUDGMENT_CRITERIA } from "./criteria";
import { OPTIONS } from "./options";
import { UTILIZATIONS } from "./utilization";
import { ADVICE_RESPONSE_SCHEMA, buildPrompt } from "./prompt";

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

describe("buildPrompt", () => {
  it("場所と入力された詳細を載せる", () => {
    const prompt = buildPrompt(REQUEST, AREA);
    expect(prompt).toContain("東京都");
    expect(prompt).toContain("世田谷区");
    expect(prompt).toContain("40坪");
    expect(prompt).toContain("築45年");
    expect(prompt).toContain("木造");
    expect(prompt).toContain("戸建て");
  });

  it("未入力の項目は「未入力」と明示する", () => {
    const prompt = buildPrompt(
      { ...REQUEST, detail: { built_years: 45 } },
      AREA,
    );
    expect(prompt).toContain("坪数：未入力");
  });

  it("オープンデータを年つきで載せる", () => {
    const prompt = buildPrompt(REQUEST, AREA);
    expect(prompt).toContain("空き家率");
    expect(prompt).toContain("10.88%");
    expect(prompt).toContain("2023年");
  });

  it("都道府県単位の指標にはその旨を添える", () => {
    expect(buildPrompt(REQUEST, AREA)).toContain("都道府県単位");
  });

  it("統計が無いときは、数値を作らないよう明示的に指示する", () => {
    const prompt = buildPrompt(REQUEST, null);
    expect(prompt).toContain("取得できませんでした");
    expect(prompt).toContain("推測で数値を書かない");
  });

  it("判断基準をすべて載せる", () => {
    const prompt = buildPrompt(REQUEST, AREA);
    for (const criterion of JUDGMENT_CRITERIA) {
      expect(prompt).toContain(criterion.title);
      for (const point of criterion.points) {
        expect(prompt).toContain(point);
      }
    }
  });

  it("6つの選択肢をすべて提示する", () => {
    const prompt = buildPrompt(REQUEST, AREA);
    expect(OPTIONS).toHaveLength(6);
    for (const o of OPTIONS) {
      expect(prompt).toContain(`${o.key}（${o.label}）`);
    }
  });

  it("活用の用途カタログを渡し、創作を禁じる", () => {
    const prompt = buildPrompt(REQUEST, AREA);
    for (const u of UTILIZATIONS) {
      expect(prompt).toContain(u.name);
      expect(prompt).toContain(u.initialCost);
    }
    expect(prompt).toContain("カタログに無い用途を創作しない");
  });

  it("情報が乏しいときは保持に倒すよう指示する", () => {
    expect(buildPrompt(REQUEST, AREA)).toContain("保持（hold）");
  });

  it("書かせる8セクションの見出しを列挙する", () => {
    const prompt = buildPrompt(REQUEST, AREA);
    for (const section of ADVICE_SECTIONS) {
      expect(prompt).toContain(section.title);
    }
  });
});

describe("ADVICE_RESPONSE_SCHEMA", () => {
  it("recommendation を6択に限定する", () => {
    expect(ADVICE_RESPONSE_SCHEMA.properties.recommendation.enum).toEqual(
      OPTIONS.map((o) => o.key),
    );
  });

  it("全セクションを必須にする", () => {
    const sections = ADVICE_RESPONSE_SCHEMA.properties.sections;
    for (const section of ADVICE_SECTIONS) {
      expect(sections.properties).toHaveProperty(section.id);
    }
    expect(sections.required).toHaveLength(ADVICE_SECTIONS.length);
  });

  it("判定根拠の配列を必須にする", () => {
    expect(ADVICE_RESPONSE_SCHEMA.required).toContain("reasons");
  });
});
