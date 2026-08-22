import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecommendationBanner } from "./RecommendationBanner";

describe("RecommendationBanner", () => {
  it("null のときは何も表示しない", () => {
    const { container } = render(<RecommendationBanner recommendation={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("売却の結果を大きく出す", () => {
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

  it("選択中の説明文が切り替わる", () => {
    const { rerender } = render(<RecommendationBanner recommendation="sell" />);
    const sell = screen.getByTestId("recommendation-lead").textContent;

    rerender(<RecommendationBanner recommendation="rent" />);
    const rent = screen.getByTestId("recommendation-lead").textContent;

    expect(sell).toBeTruthy();
    expect(sell).not.toBe(rent);
  });

  it("3つの選択肢のうち1つだけ選択状態になる", () => {
    render(<RecommendationBanner recommendation="rent" />);
    const options = screen.getAllByTestId("recommendation-option");
    expect(options).toHaveLength(3);
    expect(options.map((o) => o.getAttribute("data-selected"))).toEqual([
      "false",
      "true",
      "false",
    ]);
  });

  it("見出しのすぐ下におすすめ度ゲージを出す", () => {
    render(
      <RecommendationBanner
        recommendation="sell"
        breakdown={{ sell: 50, rent: 30, hold: 20 }}
      />,
    );
    expect(screen.getByText("おすすめ度")).toBeInTheDocument();
    expect(screen.getByText("合計 100%")).toBeInTheDocument();
  });
});
