import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import Page from "./page";

describe("空き家アドバイス画面", () => {
  it("地域選択・詳細入力・出力欄・目次が1画面に揃う", () => {
    render(<Page />);
    expect(screen.getByLabelText("都道府県")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /詳細入力/ })).toBeInTheDocument();
    expect(screen.getByTestId("advice-output")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "目次" })).toBeInTheDocument();
  });

  it("都道府県を選ぶと市区町村を文字列で入力できるようになる", async () => {
    render(<Page />);
    expect(screen.getByLabelText("市区町村")).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText("都道府県"), "京都府");
    const cityInput = screen.getByLabelText("市区町村");
    expect(cityInput).toBeEnabled();
    await userEvent.type(cityInput, "京都市中京区");
    expect(cityInput).toHaveValue("京都市中京区");
  });

  it("市区町村が未入力のあいだは診断ボタンを押せない", async () => {
    render(<Page />);
    const submit = screen.getByRole("button", { name: /診断する/ });
    expect(submit).toBeDisabled();
  });

  it("都道府県と市区町村が埋まると診断ボタンを押せる", async () => {
    render(<Page />);
    await userEvent.selectOptions(screen.getByLabelText("都道府県"), "京都府");
    await userEvent.type(screen.getByLabelText("市区町村"), "京都市中京区");
    expect(screen.getByRole("button", { name: /診断する/ })).toBeEnabled();
  });
});
