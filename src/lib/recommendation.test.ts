import { describe, expect, it } from "vitest";
import {
  RECOMMENDATION_LABELS,
  RECOMMENDATION_ORDER,
  clampScore,
} from "./recommendation";

describe("RECOMMENDATION_LABELS", () => {
  it("推奨アクションを日本語の見出し文言に変換する", () => {
    expect(RECOMMENDATION_LABELS).toEqual({
      sell: "売却",
      rent: "賃貸",
      hold: "保持",
    });
  });
});

describe("RECOMMENDATION_ORDER", () => {
  it("ゲージを並べる順番を売却・賃貸・保持で固定する", () => {
    expect(RECOMMENDATION_ORDER).toEqual(["sell", "rent", "hold"]);
  });
});

describe("clampScore", () => {
  it("0〜100 の範囲はそのまま返す", () => {
    expect(clampScore(0)).toBe(0);
    expect(clampScore(72)).toBe(72);
    expect(clampScore(100)).toBe(100);
  });

  it("範囲外の値を 0〜100 に収める", () => {
    expect(clampScore(-10)).toBe(0);
    expect(clampScore(140)).toBe(100);
  });

  it("数値でない値は 0 として扱う", () => {
    expect(clampScore(Number.NaN)).toBe(0);
    expect(clampScore(undefined)).toBe(0);
  });

  it("小数は四捨五入する", () => {
    expect(clampScore(66.6)).toBe(67);
  });
});
