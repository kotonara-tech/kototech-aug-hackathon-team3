import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AnalysisEngine } from "@/lib/types";
import { EngineBadge } from "./EngineBadge";

const GEMINI: AnalysisEngine = {
  kind: "gemini",
  model: "gemini-3.1-flash-lite",
  note: null,
};

const FALLBACK: AnalysisEngine = {
  kind: "rule-based",
  model: null,
  note: "Gemini の応答を受け取れなかったため、ルールベースで判定しました。",
};

describe("EngineBadge", () => {
  it("診断前（null）は何も表示しない", () => {
    const { container } = render(<EngineBadge engine={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("Gemini で診断したときはモデル名を出す", () => {
    render(<EngineBadge engine={GEMINI} />);
    const badge = screen.getByTestId("engine");
    expect(badge).toHaveAttribute("data-kind", "gemini");
    expect(badge).toHaveTextContent("Gemini");
    expect(badge).toHaveTextContent("gemini-3.1-flash-lite");
  });

  it("ルールベースにフォールバックしたときは理由も出す", () => {
    render(<EngineBadge engine={FALLBACK} />);
    const badge = screen.getByTestId("engine");
    expect(badge).toHaveAttribute("data-kind", "rule-based");
    expect(badge).toHaveTextContent("ルールベース");
    expect(badge).toHaveTextContent("応答を受け取れなかった");
  });

  it("判定基準のヘルプページへ導線を置く", () => {
    render(<EngineBadge engine={GEMINI} />);
    expect(screen.getByRole("link", { name: /判定基準/ })).toHaveAttribute(
      "href",
      "/help",
    );
  });
});
