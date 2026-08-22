import { describe, expect, it } from "vitest";
import { ADVICE_SECTIONS } from "./sections";

describe("ADVICE_SECTIONS", () => {
  it("4番目（保持という選択）と5番目（エリアの相場と動向）の間に活用例を挟む", () => {
    const titles = ADVICE_SECTIONS.map((section) => section.title);
    expect(titles.slice(3, 6)).toEqual([
      "保持という選択",
      "活用例",
      "エリアの相場と動向",
    ]);
  });

  it("活用例セクションが目次リンク用の id と補足文を持つ", () => {
    const usecase = ADVICE_SECTIONS.find(
      (section) => section.title === "活用例",
    );
    expect(usecase?.id).toBe("usecase");
    expect(usecase?.lead).not.toBe("");
  });

  it("セクション id が重複しない", () => {
    const ids = ADVICE_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
