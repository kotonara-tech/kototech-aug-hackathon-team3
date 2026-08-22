import { describe, expect, it } from "vitest";
import { EMPTY_ADVICE_RESULT } from "./advice";

describe("EMPTY_ADVICE_RESULT", () => {
  it("API から結果を得られなかったときの空データを表す", () => {
    expect(EMPTY_ADVICE_RESULT).toEqual({
      recommendation: null,
      usage: "",
      scores: { sell: 0, rent: 0, hold: 0 },
    });
  });
});
