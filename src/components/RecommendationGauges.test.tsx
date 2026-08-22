import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecommendationGauges } from "./RecommendationGauges";
import type { RecommendationScores } from "@/lib/types";

const SCORES: RecommendationScores = { sell: 30, rent: 82, hold: 55 };

describe("RecommendationGauges", () => {
  it("売却・賃貸・保持のゲージをこの順で並べる", () => {
    render(<RecommendationGauges scores={SCORES} recommendation="rent" />);
    const names = screen
      .getAllByRole("meter")
      .map((el) => el.getAttribute("aria-label"));
    expect(names).toEqual(["売却", "賃貸", "保持"]);
  });

  it("各ゲージがスコアを値として持つ", () => {
    render(<RecommendationGauges scores={SCORES} recommendation="rent" />);
    const rent = screen.getByRole("meter", { name: "賃貸" });
    expect(rent).toHaveAttribute("aria-valuenow", "82");
    expect(rent).toHaveAttribute("aria-valuemin", "0");
    expect(rent).toHaveAttribute("aria-valuemax", "100");
  });

  it("スコアを数値でも表示する", () => {
    render(<RecommendationGauges scores={SCORES} recommendation="rent" />);
    expect(screen.getByText("82")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.getByText("55")).toBeInTheDocument();
  });

  it("バーの長さをスコアの割合にする", () => {
    const { container } = render(
      <RecommendationGauges scores={SCORES} recommendation="rent" />,
    );
    const bar = container.querySelector('[data-testid="gauge-bar-rent"]');
    expect(bar).toHaveStyle({ width: "82%" });
  });

  it("範囲外のスコアは 0〜100 に収める", () => {
    render(
      <RecommendationGauges
        scores={{ sell: -20, rent: 130, hold: 50 }}
        recommendation="rent"
      />,
    );
    expect(screen.getByRole("meter", { name: "売却" })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    expect(screen.getByRole("meter", { name: "賃貸" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  it("推奨された選択肢のゲージに印を付ける", () => {
    render(<RecommendationGauges scores={SCORES} recommendation="rent" />);
    expect(screen.getByTestId("gauge-row-rent")).toHaveAttribute(
      "data-recommended",
      "true",
    );
    expect(screen.getByTestId("gauge-row-sell")).toHaveAttribute(
      "data-recommended",
      "false",
    );
  });
});

describe("RecommendationGauges（推奨なし）", () => {
  it("recommendation が null ならどのゲージも強調しない", () => {
    render(
      <RecommendationGauges
        scores={{ sell: 0, rent: 0, hold: 0 }}
        recommendation={null}
      />,
    );
    for (const key of ["sell", "rent", "hold"]) {
      expect(screen.getByTestId(`gauge-row-${key}`)).toHaveAttribute(
        "data-recommended",
        "false",
      );
    }
  });
});
