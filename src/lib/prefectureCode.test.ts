import { describe, expect, it } from "vitest";
import { PREFECTURES } from "./prefectures";
import { toPrefectureCode } from "./prefectureCode";

describe("toPrefectureCode", () => {
  it("全国地方公共団体コードの2桁に変換する", () => {
    expect(toPrefectureCode("北海道")).toBe("01");
    expect(toPrefectureCode("東京都")).toBe("13");
    expect(toPrefectureCode("京都府")).toBe("26");
    expect(toPrefectureCode("沖縄県")).toBe("47");
  });

  it("47都道府県すべてが 01〜47 に重複なく対応する", () => {
    const codes = PREFECTURES.map((p) => toPrefectureCode(p));
    expect(new Set(codes).size).toBe(47);
    expect(codes).not.toContain(null);
  });

  it("知らない都道府県名は null", () => {
    expect(toPrefectureCode("架空県")).toBeNull();
    expect(toPrefectureCode("")).toBeNull();
  });
});
