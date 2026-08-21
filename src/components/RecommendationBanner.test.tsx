import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecommendationBanner } from "./RecommendationBanner";

describe("RecommendationBanner", () => {
  it("診断前（null）は何も表示しない", () => {
    const { container } = render(<RecommendationBanner recommendation={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("売却の判定を見出しとして大きく出す", () => {
    render(<RecommendationBanner recommendation="sell" />);
    const banner = screen.getByTestId("recommendation-banner");
    expect(banner).toHaveAttribute("data-recommendation", "sell");
    expect(
      screen.getByRole("heading", { level: 2, name: /売却/ }),
    ).toBeInTheDocument();
  });

  it("賃貸・保持もそれぞれの語で出す", () => {
    const { rerender } = render(<RecommendationBanner recommendation="rent" />);
    expect(screen.getByTestId("recommendation-banner")).toHaveTextContent(
      "賃貸",
    );

    rerender(<RecommendationBanner recommendation="hold" />);
    expect(screen.getByTestId("recommendation-banner")).toHaveTextContent(
      "保持",
    );
  });

  it("判定ごとに補足の一文が変わる", () => {
    const { rerender } = render(<RecommendationBanner recommendation="sell" />);
    const sell = screen.getByTestId("recommendation-lead").textContent;

    rerender(<RecommendationBanner recommendation="rent" />);
    const rent = screen.getByTestId("recommendation-lead").textContent;

    expect(sell).toBeTruthy();
    expect(sell).not.toBe(rent);
  });

  it("3つの選択肢のうちどれが選ばれたか分かるように並べる", () => {
    render(<RecommendationBanner recommendation="rent" />);
    const options = screen.getAllByTestId("recommendation-option");
    expect(options).toHaveLength(3);
    expect(options.map((o) => o.getAttribute("data-selected"))).toEqual([
      "false",
      "true",
      "false",
    ]);
  });

  it("結果であることが読み上げでも分かる", () => {
    render(<RecommendationBanner recommendation="hold" />);
    expect(
      screen.getByRole("region", { name: "診断結果" }),
    ).toBeInTheDocument();
  });
});
