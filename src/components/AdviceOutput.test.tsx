import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdviceOutput } from "./AdviceOutput";
import { ADVICE_SECTIONS } from "@/lib/sections";

describe("AdviceOutput", () => {
  it("目次に定義された全セクションの見出しを描画する", () => {
    render(<AdviceOutput result={null} />);
    for (const section of ADVICE_SECTIONS) {
      expect(
        screen.getByRole("heading", { name: section.title }),
      ).toBeInTheDocument();
    }
  });

  it("各セクションが目次から参照できる id を持つ", () => {
    const { container } = render(<AdviceOutput result={null} />);
    for (const section of ADVICE_SECTIONS) {
      expect(container.querySelector(`#${section.id}`)).not.toBeNull();
    }
  });

  it("結果が未取得のときは各セクションにプレースホルダを出す", () => {
    render(<AdviceOutput result={null} />);
    expect(screen.getAllByTestId("section-placeholder")).toHaveLength(
      ADVICE_SECTIONS.length,
    );
  });
});
