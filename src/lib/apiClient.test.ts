import { afterEach, describe, expect, it, vi } from "vitest";
import { ADVICE_ENDPOINT, postAdvice } from "./apiClient";
import type { AdviceRequest, AdviceResult } from "./types";

const REQUEST: AdviceRequest = {
  prefecture: "京都府",
  city: "京都市中京区",
  detail: { tsubo: 35 },
};

const RESULT: AdviceResult = {
  recommendation: "sell",
  sections: { summary: "売却が有力です。" },
  dataSource: {
    available: true,
    source: "統計ダッシュボード",
    region: { code: "26104", name: "京都市中京区" },
    indicators: [
      { label: "空き家率", display: "10.82%", year: 2023, scope: "city" },
    ],
    note: null,
  },
  engine: { kind: "gemini", model: "gemini-3.1-flash-lite", note: null },
};

function mockFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("postAdvice", () => {
  it("入力内容を JSON で POST する", async () => {
    const fetchMock = mockFetch(Response.json(RESULT));
    await postAdvice(REQUEST);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(ADVICE_ENDPOINT);
    expect(init.method).toBe("POST");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual(REQUEST);
  });

  it("成功レスポンスを診断結果として返す", async () => {
    mockFetch(Response.json(RESULT));
    await expect(postAdvice(REQUEST)).resolves.toEqual(RESULT);
  });

  it("API がエラーを返したら本文のメッセージ付きで例外を投げる", async () => {
    mockFetch(Response.json({ error: "都道府県は必須です" }, { status: 400 }));
    await expect(postAdvice(REQUEST)).rejects.toThrow("都道府県は必須です");
  });

  it("JSON でないエラー応答でもステータス付きで例外を投げる", async () => {
    mockFetch(new Response("Bad Gateway", { status: 502 }));
    await expect(postAdvice(REQUEST)).rejects.toThrow(/502/);
  });

  it("中断シグナルを fetch に渡す", async () => {
    const fetchMock = mockFetch(Response.json(RESULT));
    const controller = new AbortController();
    await postAdvice(REQUEST, controller.signal);
    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
  });
});
