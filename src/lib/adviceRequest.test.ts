import { describe, expect, it } from "vitest";
import { buildAdviceRequest } from "./adviceRequest";
import type { PropertyDetail } from "./types";

const EMPTY_DETAIL: PropertyDetail = {
  tsubo: "",
  builtYears: "",
  structure: "",
  propertyType: "",
  floors: "",
  parking: "",
};

const FULL_DETAIL: PropertyDetail = {
  tsubo: "35",
  builtYears: "40",
  structure: "木造",
  propertyType: "戸建て",
  floors: "2階建て",
  parking: "あり（1台）",
};

describe("buildAdviceRequest", () => {
  it("都道府県と市区町村を送信用の形に詰める", () => {
    const req = buildAdviceRequest("京都府", "京都市中京区", EMPTY_DETAIL);
    expect(req.prefecture).toBe("京都府");
    expect(req.city).toBe("京都市中京区");
  });

  it("市区町村の前後の空白は落として送る", () => {
    const req = buildAdviceRequest("京都府", "  京都市中京区 ", EMPTY_DETAIL);
    expect(req.city).toBe("京都市中京区");
  });

  it("詳細項目は snake_case のキーで送る", () => {
    const req = buildAdviceRequest("東京都", "世田谷区", FULL_DETAIL);
    expect(req.detail).toEqual({
      tsubo: 35,
      built_years: 40,
      structure: "木造",
      property_type: "戸建て",
      floors: "2階建て",
      parking: "あり（1台）",
    });
  });

  it("坪数と築年数は数値に変換する", () => {
    const req = buildAdviceRequest("東京都", "世田谷区", {
      ...EMPTY_DETAIL,
      tsubo: "35.5",
      builtYears: "40",
    });
    expect(req.detail.tsubo).toBe(35.5);
    expect(req.detail.built_years).toBe(40);
  });

  it("未入力の詳細項目はキーごと省く", () => {
    const req = buildAdviceRequest("東京都", "世田谷区", {
      ...EMPTY_DETAIL,
      structure: "木造",
    });
    expect(req.detail).toEqual({ structure: "木造" });
  });

  it("すべて未入力なら detail は空オブジェクトになる", () => {
    const req = buildAdviceRequest("東京都", "世田谷区", EMPTY_DETAIL);
    expect(req.detail).toEqual({});
  });

  it("数値として解釈できない坪数は省く", () => {
    const req = buildAdviceRequest("東京都", "世田谷区", {
      ...EMPTY_DETAIL,
      tsubo: "ひろい",
    });
    expect(req.detail).toEqual({});
  });

  it("JSON.stringify できる（undefined を混ぜない）", () => {
    const req = buildAdviceRequest("東京都", "世田谷区", EMPTY_DETAIL);
    expect(JSON.parse(JSON.stringify(req))).toEqual(req);
  });
});
