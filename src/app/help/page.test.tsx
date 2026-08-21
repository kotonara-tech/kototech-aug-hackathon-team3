import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JUDGMENT_CRITERIA } from "@/lib/advice/criteria";
import { DEFAULT_MODEL } from "@/lib/gemini";
import { ADVICE_SECTIONS } from "@/lib/sections";
import HelpPage from "./page";

describe("判定基準のヘルプページ", () => {
  it("見出しがある", () => {
    render(<HelpPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /判定/ }),
    ).toBeInTheDocument();
  });

  it("判断基準をすべて見出しと指針つきで載せる", () => {
    render(<HelpPage />);
    for (const criterion of JUDGMENT_CRITERIA) {
      expect(
        screen.getByRole("heading", { name: new RegExp(criterion.title) }),
      ).toBeInTheDocument();
      for (const point of criterion.points) {
        expect(screen.getByText(point)).toBeInTheDocument();
      }
    }
  });

  it("判定に使う仕組み（Gemini）と既定モデル名を書く", () => {
    render(<HelpPage />);
    expect(screen.getByTestId("engine-explanation")).toHaveTextContent(
      "Gemini",
    );
    expect(screen.getByTestId("engine-explanation")).toHaveTextContent(
      DEFAULT_MODEL,
    );
  });

  it("フォールバックの説明を書く", () => {
    render(<HelpPage />);
    expect(screen.getByTestId("engine-explanation")).toHaveTextContent(
      "ルールベース",
    );
  });

  it("使っているオープンデータの一覧を載せる", () => {
    render(<HelpPage />);
    const data = screen.getByTestId("data-explanation");
    expect(data).toHaveTextContent("空き家率");
    expect(data).toHaveTextContent("統計ダッシュボード");
    expect(data).toHaveTextContent("都道府県");
  });

  it("出力される8セクションを列挙する", () => {
    render(<HelpPage />);
    const sections = screen.getByTestId("sections-explanation");
    for (const section of ADVICE_SECTIONS) {
      expect(sections).toHaveTextContent(section.title);
    }
  });

  it("情報が乏しいときは保持に倒すことを書く", () => {
    render(<HelpPage />);
    expect(screen.getByTestId("fallback-policy")).toHaveTextContent("保持");
  });

  it("診断結果が目安であることを断る", () => {
    render(<HelpPage />);
    expect(screen.getByTestId("disclaimer")).toHaveTextContent("専門家");
  });

  it("診断画面に戻る導線がある（ページ上部と下部）", () => {
    render(<HelpPage />);
    const links = screen.getAllByRole("link", { name: /診断/ });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "/");
    }
  });
});
