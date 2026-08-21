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

  it("都道府県を選ぶと市区町村セレクトが有効になる", async () => {
    render(<Page />);
    expect(screen.getByLabelText("市区町村")).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText("都道府県"), "京都府");
    expect(screen.getByLabelText("市区町村")).toBeEnabled();
  });

  it("市区町村が未選択のあいだは診断ボタンを押せない", async () => {
    render(<Page />);
    const submit = screen.getByRole("button", { name: /診断する/ });
    expect(submit).toBeDisabled();
  });
});
