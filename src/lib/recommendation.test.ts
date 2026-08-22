import { describe, expect, it } from "vitest";
import { RECOMMENDATION_LABELS } from "./recommendation";

describe("RECOMMENDATION_LABELS", () => {
  it("推奨アクションを日本語の見出し文言に変換する", () => {
    expect(RECOMMENDATION_LABELS).toEqual({
      sell: "売却",
      rent: "賃貸",
      hold: "保持",
    });
  });
});
