import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const PAYLOAD = {
  prefecture: "京都府",
  city: "京都市中京区",
  detail: { tsubo: 35 },
};

const RESULT = {
  recommendation: "sell",
  usage: "売却して現金化する。",
  scores: { sell: 78, rent: 40, hold: 25 },
};

function postRequest(body: unknown = PAYLOAD) {
  return new Request("http://localhost:3000/api/advice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/advice", () => {
  it("受け取った JSON を API_BASE_URL の /advice へ転送する", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:8000");
    const fetchMock = vi.fn().mockResolvedValue(Response.json(RESULT));
    vi.stubGlobal("fetch", fetchMock);

    await POST(postRequest());

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:8000/advice");
    expect(init.method).toBe("POST");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual(PAYLOAD);
  });

  it("API_BASE_URL の末尾スラッシュがあっても二重スラッシュにしない", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:8000/");
    const fetchMock = vi.fn().mockResolvedValue(Response.json(RESULT));
    vi.stubGlobal("fetch", fetchMock);

    await POST(postRequest());

    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/advice");
  });

  it("API の応答をステータスごとそのまま返す", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:8000");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(RESULT)));

    const res = await POST(postRequest());

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual(RESULT);
  });

  it("API がエラーを返したらそのステータスを引き継ぐ", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:8000");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ error: "だめ" }, { status: 400 })),
    );

    const res = await POST(postRequest());

    expect(res.status).toBe(400);
  });

  it("API_BASE_URL が未設定なら 500 を返し API を呼ばない", async () => {
    vi.stubEnv("API_BASE_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(postRequest());

    expect(res.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(res.json()).resolves.toHaveProperty("error");
  });

  it("API に到達できないときは 502 を返す", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:8000");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));

    const res = await POST(postRequest());

    expect(res.status).toBe(502);
    await expect(res.json()).resolves.toHaveProperty("error");
  });

  it("本文が JSON でなければ 400 を返す", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:8000");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(
      new Request("http://localhost:3000/api/advice", {
        method: "POST",
        body: "not json",
      }),
    );

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
