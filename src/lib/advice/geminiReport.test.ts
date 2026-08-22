import { describe, expect, it } from "vitest";
import { buildAreaStats, type AreaStats } from "../areaStats";
import { ADVICE_SECTIONS } from "../sections";
import { toAdviceResult } from "./geminiReport";

const AREA: AreaStats = buildAreaStats(
  { code: "13112", name: "世田谷区" },
  {
    vacancyRate: [{ year: 2023, value: 10.88 }],
    vacantHomes: [],
    population: [],
    agingRate: [],
    landPrice: [],
  },
);

function fullSections(text = "本文") {
  return Object.fromEntries(ADVICE_SECTIONS.map((s) => [s.id, `${s.title}の${text}`]));
}

const RAW = {
  recommendation: "sell",
  reasons: ["築45年で建物価値が残っていないため。", "地価が高く換金性があるため。"],
  sections: fullSections(),
};

describe("toAdviceResult", () => {
  it("Gemini の応答を診断結果に変換する", () => {
    const result = toAdviceResult(RAW, AREA, "gemini-3.1-flash-lite");
    expect(result?.recommendation).toBe("sell");
    expect(result?.sections.market).toBeTruthy();
  });

  it("使ったモデル名を engine に載せる", () => {
    const result = toAdviceResult(RAW, AREA, "gemini-3.1-flash-lite");
    expect(result?.engine).toEqual({
      kind: "gemini",
      model: "gemini-3.1-flash-lite",
      note: null,
    });
  });

  it("判定根拠を総合診断の末尾に付ける", () => {
    const summary = toAdviceResult(RAW, AREA, "m")?.sections.summary ?? "";
    expect(summary).toContain("【判定の根拠】");
    expect(summary).toContain("築45年で建物価値が残っていないため。");
  });

  it("根拠が空なら根拠の見出しを付けない", () => {
    const summary =
      toAdviceResult({ ...RAW, reasons: [] }, AREA, "m")?.sections.summary ?? "";
    expect(summary).not.toContain("【判定の根拠】");
  });

  it("オープンデータの取得状況も引き継ぐ", () => {
    const result = toAdviceResult(RAW, AREA, "m");
    expect(result?.dataSource.available).toBe(true);
    expect(result?.dataSource.region).toEqual({
      code: "13112",
      name: "世田谷区",
    });
  });

  it("統計が無くても変換できる", () => {
    const result = toAdviceResult(RAW, null, "m");
    expect(result?.dataSource.available).toBe(false);
  });

  it("recommendation が3択以外なら null", () => {
    expect(toAdviceResult({ ...RAW, recommendation: "sell!" }, AREA, "m")).toBeNull();
  });

  it("セクションが1つでも欠けていたら null", () => {
    const sections = fullSections();
    delete sections.utilize;
    expect(toAdviceResult({ ...RAW, sections }, AREA, "m")).toBeNull();
  });

  it("セクションが空文字なら null", () => {
    expect(
      toAdviceResult({ ...RAW, sections: { ...fullSections(), risk: "  " } }, AREA, "m"),
    ).toBeNull();
  });

  it("形が違うものを渡されても例外を投げず null", () => {
    expect(toAdviceResult(null, AREA, "m")).toBeNull();
    expect(toAdviceResult("文字列", AREA, "m")).toBeNull();
    expect(toAdviceResult({}, AREA, "m")).toBeNull();
    expect(toAdviceResult({ recommendation: "sell" }, AREA, "m")).toBeNull();
  });

  it("reasons が配列でなくても本文が揃っていれば通す", () => {
    const result = toAdviceResult({ ...RAW, reasons: "こわれた" }, AREA, "m");
    expect(result?.recommendation).toBe("sell");
    expect(result?.sections.summary).not.toContain("【判定の根拠】");
  });
});
