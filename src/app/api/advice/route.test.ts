import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const PAYLOAD = {
  prefecture: "東京都",
  city: "世田谷区",
  detail: { tsubo: 40, built_years: 45, structure: "木造" },
};

function postRequest(body: unknown = PAYLOAD) {
  return new Request("http://localhost:3000/api/advice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function regionResponse(children: { code: string; name: string }[]) {
  return Response.json({
    GET_META_REGION_INF: {
      RESULT: { status: "0" },
      METADATA_INF: {
        CLASS_INF: {
          CLASS_OBJ: [
            {
              "@name": "東京都",
              CLASS: children.map((c) => ({
                "@regionCode": c.code,
                "@name": c.name,
              })),
            },
          ],
        },
      },
    },
  });
}

function dataResponse(values: [string, string][]) {
  return Response.json({
    GET_STATS: {
      RESULT: { status: "0" },
      STATISTICAL_DATA: {
        DATA_INF: {
          DATA_OBJ: values.map(([time, value]) => ({
            VALUE: { "@time": time, "@unit": "001", $: value },
          })),
        },
      },
    },
  });
}

/** 世田谷区が引けて、指標も返る状態を作る */
function stubOpenData() {
  const mock = vi.fn((url: string, init?: RequestInit) => {
    void init;
    return Promise.resolve(
      url.includes("getRegionInfo")
        ? regionResponse([{ code: "13112", name: "世田谷区" }])
        : dataResponse([["2023FY00", "10.88"]]),
    );
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/advice", () => {
  it("入力とオープンデータから診断レポートを組み立てて返す", async () => {
    stubOpenData();
    const res = await POST(postRequest());

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.recommendation).toBe("sell");
    expect(Object.keys(body.sections)).toContain("summary");
  });

  it("API キーを送らずに市区町村コードを引いて指標を取る", async () => {
    const mock = stubOpenData();
    await POST(postRequest());

    const [regionUrl, regionInit] = mock.mock.calls[0];
    expect(regionUrl).toContain("ParentRegionCode=13000");
    expect(regionInit).toBeUndefined();
    expect(
      mock.mock.calls.some((c) => c[0].includes("RegionCode=13112")),
    ).toBe(true);
  });

  it("地価だけは都道府県コードで取りに行く", async () => {
    const mock = stubOpenData();
    await POST(postRequest());

    expect(
      mock.mock.calls.some(
        (c) =>
          c[0].includes("0703020000000010010") &&
          c[0].includes("RegionCode=13000"),
      ),
    ).toBe(true);
  });

  it("取得できた指標を dataSource に載せて返す", async () => {
    stubOpenData();
    const body = await (await POST(postRequest())).json();

    expect(body.dataSource.available).toBe(true);
    expect(body.dataSource.region).toEqual({ code: "13112", name: "世田谷区" });
    expect(body.dataSource.indicators.length).toBeGreaterThan(0);
  });

  it("市区町村を照合できなければ available:false で診断だけ返す", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => Promise.resolve(regionResponse([]))),
    );

    const res = await POST(postRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.dataSource.available).toBe(false);
    expect(body.dataSource.note).toBeTruthy();
    expect(body.recommendation).toBe("sell");
  });

  it("外部 API が落ちていても診断自体は返す", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNRESET")));

    const res = await POST(postRequest());

    expect(res.status).toBe(200);
    expect((await res.json()).dataSource.available).toBe(false);
  });

  it("都道府県が空なら 400", async () => {
    const res = await POST(postRequest({ ...PAYLOAD, prefecture: "" }));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toHaveProperty("error");
  });

  it("市区町村が空なら 400", async () => {
    const res = await POST(postRequest({ ...PAYLOAD, city: "   " }));
    expect(res.status).toBe(400);
  });

  it("知らない都道府県名なら 400", async () => {
    const res = await POST(postRequest({ ...PAYLOAD, prefecture: "架空県" }));
    expect(res.status).toBe(400);
  });

  it("本文が JSON でなければ 400", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/advice", {
        method: "POST",
        body: "not json",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("detail が無くても診断できる", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const res = await POST(
      postRequest({ prefecture: "東京都", city: "世田谷区" }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).recommendation).toBe("hold");
  });
});
