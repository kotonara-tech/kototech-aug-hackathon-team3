import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LocationSelector } from "./LocationSelector";

describe("LocationSelector", () => {
  it("都道府県セレクトに47都道府県が並ぶ", () => {
    render(
      <LocationSelector
        prefecture=""
        city=""
        cities={[]}
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    const pref = screen.getByLabelText("都道府県");
    // プレースホルダ1件 + 47都道府県
    expect(pref.querySelectorAll("option")).toHaveLength(48);
    expect(screen.getByRole("option", { name: "東京都" })).toBeInTheDocument();
  });

  it("都道府県未選択のあいだ市区町村セレクトは操作できない", () => {
    render(
      <LocationSelector
        prefecture=""
        city=""
        cities={[]}
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    expect(screen.getByLabelText("市区町村")).toBeDisabled();
  });

  it("都道府県を選ぶと onPrefectureChange が選択値で呼ばれる", async () => {
    const onPrefectureChange = vi.fn();
    render(
      <LocationSelector
        prefecture=""
        city=""
        cities={[]}
        onPrefectureChange={onPrefectureChange}
        onCityChange={() => {}}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText("都道府県"), "東京都");
    expect(onPrefectureChange).toHaveBeenCalledWith("東京都");
  });

  it("市区町村候補が空のときは API 未接続である旨を表示する", () => {
    render(
      <LocationSelector
        prefecture="東京都"
        city=""
        cities={[]}
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    expect(screen.getByTestId("city-empty-note")).toBeInTheDocument();
  });

  it("市区町村候補が渡されれば選択肢として並ぶ", () => {
    render(
      <LocationSelector
        prefecture="東京都"
        city=""
        cities={["世田谷区", "杉並区"]}
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    const city = screen.getByLabelText("市区町村");
    expect(city).toBeEnabled();
    expect(city.querySelectorAll("option")).toHaveLength(3);
  });
});
