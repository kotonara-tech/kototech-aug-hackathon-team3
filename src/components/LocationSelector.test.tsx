import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LocationSelector } from "./LocationSelector";

/** 制御コンポーネントなので、入力の積み上がりは呼び出し側の state ごと検証する */
function ControlledCity({ onCityChange }: { onCityChange: (v: string) => void }) {
  const [city, setCity] = useState("");
  return (
    <LocationSelector
      prefecture="東京都"
      city={city}
      onPrefectureChange={() => {}}
      onCityChange={(v) => {
        setCity(v);
        onCityChange(v);
      }}
    />
  );
}

describe("LocationSelector", () => {
  it("都道府県セレクトに47都道府県が並ぶ", () => {
    render(
      <LocationSelector
        prefecture=""
        city=""
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    const pref = screen.getByLabelText("都道府県");
    // プレースホルダ1件 + 47都道府県
    expect(pref.querySelectorAll("option")).toHaveLength(48);
    expect(screen.getByRole("option", { name: "東京都" })).toBeInTheDocument();
  });

  it("都道府県を選ぶと onPrefectureChange が選択値で呼ばれる", async () => {
    const onPrefectureChange = vi.fn();
    render(
      <LocationSelector
        prefecture=""
        city=""
        onPrefectureChange={onPrefectureChange}
        onCityChange={() => {}}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText("都道府県"), "東京都");
    expect(onPrefectureChange).toHaveBeenCalledWith("東京都");
  });

  it("市区町村は文字列で入力するテキスト欄である", () => {
    render(
      <LocationSelector
        prefecture="東京都"
        city=""
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    const cityInput = screen.getByLabelText("市区町村");
    expect(cityInput.tagName).toBe("INPUT");
    expect(cityInput).toHaveAttribute("type", "text");
  });

  it("都道府県未選択のあいだ市区町村欄は入力できない", () => {
    render(
      <LocationSelector
        prefecture=""
        city=""
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    expect(screen.getByLabelText("市区町村")).toBeDisabled();
  });

  it("市区町村を入力すると onCityChange が入力値で呼ばれる", async () => {
    const onCityChange = vi.fn();
    render(<ControlledCity onCityChange={onCityChange} />);
    const cityInput = screen.getByLabelText("市区町村");
    expect(cityInput).toBeEnabled();
    await userEvent.type(cityInput, "世田谷区");
    expect(onCityChange).toHaveBeenLastCalledWith("世田谷区");
    expect(cityInput).toHaveValue("世田谷区");
  });

  it("渡された市区町村の値が入力欄に表示される", () => {
    render(
      <LocationSelector
        prefecture="東京都"
        city="杉並区"
        onPrefectureChange={() => {}}
        onCityChange={() => {}}
      />,
    );
    expect(screen.getByLabelText("市区町村")).toHaveValue("杉並区");
  });
});
