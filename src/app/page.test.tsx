import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { postAdvice } from "@/lib/apiClient";
import type { AdviceResult } from "@/lib/types";
import Page from "./page";

vi.mock("@/lib/apiClient", () => ({ postAdvice: vi.fn() }));

const postAdviceMock = vi.mocked(postAdvice);

beforeEach(() => {
  postAdviceMock.mockReset();
  postAdviceMock.mockResolvedValue({
    recommendation: "sell",
    usage: "売却して現金化し、解体費用に充てる活用が見込めます。",
    scores: { sell: 78, rent: 40, hold: 25 },
  });
});

/** 地域と詳細を埋めて診断ボタンを返す */
async function fillForm() {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByLabelText("都道府県"), "京都府");
  await user.type(screen.getByLabelText("市区町村"), "京都市中京区");
  await user.click(screen.getByRole("button", { name: /詳細入力/ }));
  await user.type(screen.getByLabelText("坪数"), "35");
  return { user, submit: screen.getByRole("button", { name: /診断する/ }) };
}

describe("空き家アドバイス画面", () => {
  it("地域選択・詳細入力・出力欄が1画面に揃う", () => {
    render(<Page />);
    expect(screen.getByLabelText("都道府県")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /詳細入力/ })).toBeInTheDocument();
    expect(screen.getByTestId("advice-output")).toBeInTheDocument();
  });

  it("結果画面に目次は置かない", () => {
    render(<Page />);
    expect(screen.queryByRole("navigation", { name: "目次" })).toBeNull();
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

  it("診断ボタンを押すと入力内容が JSON 形式で API に送信される", async () => {
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    await waitFor(() => expect(postAdviceMock).toHaveBeenCalledTimes(1));
    expect(postAdviceMock).toHaveBeenCalledWith({
      prefecture: "京都府",
      city: "京都市中京区",
      detail: { tsubo: 35 },
    });
  });

  it("送信中は診断ボタンを押せない", async () => {
    let release: (value: AdviceResult) => void = () => {};
    postAdviceMock.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    await waitFor(() => expect(submit).toBeDisabled());
    expect(screen.getByRole("button", { name: /診断中/ })).toBeInTheDocument();
    release({
      recommendation: "sell",
      usage: "活用文",
      scores: { sell: 78, rent: 40, hold: 25 },
    });
  });

  it("診断結果を受け取ると出力欄に反映される", async () => {
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    expect(
      await screen.findByRole("heading", { level: 2, name: "売却" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("売却して現金化し、解体費用に充てる活用が見込めます。"),
    ).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "売却" })).toHaveAttribute(
      "aria-valuenow",
      "78",
    );
  });

  it("送信に失敗するとエラーメッセージを表示する", async () => {
    postAdviceMock.mockRejectedValue(new Error("APIに接続できません"));
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    const error = await screen.findByTestId("submit-error");
    expect(error).toHaveTextContent("APIに接続できません");
    expect(submit).toBeEnabled();
  });

  it("API に接続できないときは結果欄を空データで表示する", async () => {
    postAdviceMock.mockRejectedValue(new Error("APIに接続できません"));
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    expect(
      await screen.findByRole("heading", { level: 2, name: "—" }),
    ).toBeInTheDocument();
    for (const name of ["売却", "賃貸", "保持"]) {
      expect(screen.getByRole("meter", { name })).toHaveAttribute(
        "aria-valuenow",
        "0",
      );
    }
    expect(screen.getByTestId("usage-empty")).toBeInTheDocument();
  });
});
