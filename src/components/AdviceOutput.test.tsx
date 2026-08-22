import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdviceOutput } from "./AdviceOutput";
import type { AdviceResult } from "@/lib/types";

const RESULT: AdviceResult = {
  recommendation: "rent",
  usage: "1階を店舗に改装し、2階を住居として貸し出す活用が見込めます。",
};

describe("AdviceOutput", () => {
  it("推奨アクションを大きな見出しとして表示する", () => {
    render(<AdviceOutput result={RESULT} />);
    expect(
      screen.getByRole("heading", { level: 2, name: "賃貸" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["sell", "売却"],
    ["rent", "賃貸"],
    ["hold", "保持"],
  ] as const)("recommendation が %s なら見出しは %s", (recommendation, label) => {
    render(<AdviceOutput result={{ recommendation, usage: "活用文" }} />);
    expect(
      screen.getByRole("heading", { level: 2, name: label }),
    ).toBeInTheDocument();
  });

  it("見出しに続けて活用方法の文章を表示する", () => {
    render(<AdviceOutput result={RESULT} />);
    expect(screen.getByText(RESULT.usage)).toBeInTheDocument();
  });

  it("結果が未取得のときはプレースホルダだけを出す", () => {
    render(<AdviceOutput result={null} />);
    expect(screen.getByTestId("advice-placeholder")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });
});
