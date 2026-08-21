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
    sections: { summary: "売却が有力です。" },
    dataSource: {
      available: true,
      source: "統計ダッシュボード（総務省統計局・利用登録不要の公開API）",
      region: { code: "26104", name: "京都市中京区" },
      indicators: [
        { label: "空き家率", display: "10.82%", year: 2023, scope: "city" },
      ],
      note: null,
    },
    engine: { kind: "gemini", model: "gemini-3.1-flash-lite", note: null },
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
      sections: {},
      dataSource: {
        available: false,
        source: "統計ダッシュボード",
        region: null,
        indicators: [],
        note: null,
      },
    engine: { kind: "gemini", model: "gemini-3.1-flash-lite", note: null },
    });
  });

  it("診断結果を受け取ると出力欄に反映される", async () => {
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    expect(await screen.findByText("売却が有力です。")).toBeInTheDocument();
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

  it("診断前はオープンデータの取得状況を表示しない", () => {
    render(<Page />);
    expect(screen.queryByTestId("data-source")).not.toBeInTheDocument();
  });

  it("診断するとオープンデータを取得できたことを表示する", async () => {
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    const badge = await screen.findByTestId("data-source");
    expect(badge).toHaveAttribute("data-available", "true");
    expect(badge).toHaveTextContent("京都市中京区");
    expect(badge).toHaveTextContent("空き家率");
  });

  it("オープンデータを取得できなかったときはその旨を表示する", async () => {
    postAdviceMock.mockResolvedValue({
      recommendation: "hold",
      sections: {},
      dataSource: {
        available: false,
        source: "統計ダッシュボード（総務省統計局・利用登録不要の公開API）",
        region: null,
        indicators: [],
        note: "市区町村名を照合できませんでした。",
      },
    engine: { kind: "gemini", model: "gemini-3.1-flash-lite", note: null },
    });
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    const badge = await screen.findByTestId("data-source");
    expect(badge).toHaveAttribute("data-available", "false");
    expect(badge).toHaveTextContent("取得できませんでした");
  });

  it("ヘッダーから判定基準のヘルプページへ行ける", () => {
    render(<Page />);
    expect(screen.getByRole("link", { name: "判定基準" })).toHaveAttribute(
      "href",
      "/help",
    );
  });

  it("診断前は診断に使った仕組みを表示しない", () => {
    render(<Page />);
    expect(screen.queryByTestId("engine")).not.toBeInTheDocument();
  });

  it("診断するとどの仕組みで判定したかを表示する", async () => {
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    const engine = await screen.findByTestId("engine");
    expect(engine).toHaveAttribute("data-kind", "gemini");
    expect(engine).toHaveTextContent("gemini-3.1-flash-lite");
  });

  it("診断前は判定バナーを表示しない", () => {
    render(<Page />);
    expect(
      screen.queryByTestId("recommendation-banner"),
    ).not.toBeInTheDocument();
  });

  it("診断すると結果欄の冒頭に判定を大きく表示する", async () => {
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    const banner = await screen.findByTestId("recommendation-banner");
    expect(banner).toHaveAttribute("data-recommendation", "sell");
    expect(banner).toHaveTextContent("売却");
  });

  it("判定バナーは診断の仕組みや本文より前に置く", async () => {
    render(<Page />);
    const { user, submit } = await fillForm();
    await user.click(submit);

    const banner = await screen.findByTestId("recommendation-banner");
    const engine = screen.getByTestId("engine");
    const output = screen.getByTestId("advice-output");

    // DOCUMENT_POSITION_FOLLOWING = 4（banner より後ろにある）
    expect(banner.compareDocumentPosition(engine) & 4).toBeTruthy();
    expect(banner.compareDocumentPosition(output) & 4).toBeTruthy();
  });
});
