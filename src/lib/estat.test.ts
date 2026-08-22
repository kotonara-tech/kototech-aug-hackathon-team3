import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSeries, findRegion } from "./estat";

function regionResponse(
  parentName: string,
  children: { code: string; name: string; level?: string }[],
) {
  return Response.json({
    GET_META_REGION_INF: {
      RESULT: { status: "0" },
      METADATA_INF: {
        CLASS_INF: {
          CLASS_OBJ: [
            {
              "@name": parentName,
              CLASS: children.map((c) => ({
                "@regionCode": c.code,
                "@name": c.name,
                "@level": c.level ?? "9",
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

// Response は本文を一度しか読めないため、呼ぶたびに作る
const TOKYO = () =>
  regionResponse("東京都", [
    { code: "13100", name: "特別区部", level: "7" },
    { code: "13201", name: "八王子市" },
  ]);
const WARDS = () =>
  regionResponse("特別区部", [
    { code: "13101", name: "千代田区" },
    { code: "13112", name: "世田谷区" },
  ]);

function stubFetch(handler: (url: string) => Response) {
  const mock = vi.fn((url: string, init?: RequestInit) => {
    void init;
    return Promise.resolve(handler(url));
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("findRegion", () => {
  it("都道府県コードから市区町村一覧を引いて名前で照合する", async () => {
    const mock = stubFetch(TOKYO);
    await expect(findRegion("13", "八王子市")).resolves.toEqual({
      code: "13201",
      name: "八王子市",
    });
    expect(mock.mock.calls[0][0]).toContain("ParentRegionCode=13000");
  });

  it("APIキーを一切送らない（利用登録不要のため）", async () => {
    const mock = stubFetch(TOKYO);
    await findRegion("13", "八王子市");
    expect(mock.mock.calls[0][1]).toBeUndefined();
  });

  it("特別区部の下にある区も1階層たどって見つける", async () => {
    stubFetch((url) => (url.includes("13100") ? WARDS() : TOKYO()));
    await expect(findRegion("13", "世田谷区")).resolves.toEqual({
      code: "13112",
      name: "世田谷区",
    });
  });

  it("郡の下にある町村も見つける（コード末尾が00でない中間ノード）", async () => {
    const nara = () =>
      regionResponse("奈良県", [
        { code: "29201", name: "奈良市" },
        { code: "29340", name: "生駒郡", level: "6" },
      ]);
    const gun = () =>
      regionResponse("生駒郡", [
        { code: "29342", name: "斑鳩町" },
        { code: "29343", name: "安堵町" },
      ]);
    stubFetch((url) => (url.includes("29340") ? gun() : nara()));

    await expect(findRegion("29", "斑鳩町")).resolves.toMatchObject({
      code: "29342",
    });
  });

  it("郡名を付けた「生駒郡斑鳩町」でも照合する", async () => {
    const nara = () =>
      regionResponse("奈良県", [{ code: "29340", name: "生駒郡", level: "6" }]);
    const gun = () =>
      regionResponse("生駒郡", [{ code: "29342", name: "斑鳩町" }]);
    stubFetch((url) => (url.includes("29340") ? gun() : nara()));

    await expect(findRegion("29", "生駒郡斑鳩町")).resolves.toMatchObject({
      code: "29342",
    });
  });

  it("市（level 9）の下は探しに行かない", async () => {
    const mock = stubFetch(TOKYO);
    await findRegion("13", "存在しない町");
    // 特別区部（level 7）だけ潜り、八王子市（level 9）は潜らない
    expect(mock.mock.calls).toHaveLength(2);
  });

  it("政令市は「京都市中京区」のような連結名でも照合する", async () => {
    const kyoto = () =>
      regionResponse("京都府", [
        { code: "26100", name: "京都市", level: "8" },
        { code: "26201", name: "福知山市" },
      ]);
    const kyotoCity = () =>
      regionResponse("京都市", [{ code: "26104", name: "中京区" }]);
    stubFetch((url) => (url.includes("26100") ? kyotoCity() : kyoto()));

    await expect(findRegion("26", "京都市中京区")).resolves.toEqual({
      code: "26104",
      name: "京都市中京区",
    });
  });

  it("空白や全角空白を無視して照合する", async () => {
    stubFetch(TOKYO);
    await expect(findRegion("13", " 八王子　市 ")).resolves.toMatchObject({
      code: "13201",
    });
  });

  it("子要素が1件だけでオブジェクトで返っても扱える", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          GET_META_REGION_INF: {
            RESULT: { status: "0" },
            METADATA_INF: {
              CLASS_INF: {
                CLASS_OBJ: {
                  "@name": "東京都",
                  CLASS: { "@regionCode": "13201", "@name": "八王子市" },
                },
              },
            },
          },
        }),
      ),
    );
    await expect(findRegion("13", "八王子市")).resolves.toMatchObject({
      code: "13201",
    });
  });

  it("既定では公開エンドポイントを叩く", async () => {
    const mock = stubFetch(TOKYO);
    await findRegion("13", "八王子市");
    expect(mock.mock.calls[0][0]).toContain(
      "https://dashboard.e-stat.go.jp/api/1.0/Json/",
    );
  });

  it("ESTAT_API_BASE で向き先を差し替えられる", async () => {
    vi.stubEnv("ESTAT_API_BASE", "http://localhost:9999/stub");
    const mock = stubFetch(TOKYO);
    await findRegion("13", "八王子市");
    expect(mock.mock.calls[0][0]).toContain("http://localhost:9999/stub/");
  });

  it("見つからなければ null", async () => {
    stubFetch(TOKYO);
    await expect(findRegion("13", "架空市")).resolves.toBeNull();
  });

  it("通信に失敗しても例外を投げず null", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(findRegion("13", "八王子市")).resolves.toBeNull();
  });
});

describe("fetchSeries", () => {
  it("指標コードと地域コードで getData を呼ぶ", async () => {
    const mock = stubFetch(() => dataResponse([["2023FY00", "10.88"]]));
    await fetchSeries("0801010101000020040", "13112");
    const url = mock.mock.calls[0][0];
    expect(url).toContain("IndicatorCode=0801010101000020040");
    expect(url).toContain("RegionCode=13112");
  });

  it("年と数値に整えて古い順に返す", async () => {
    stubFetch(() =>
      dataResponse([
        ["2018FY00", "9.64"],
        ["2023FY00", "10.88"],
      ]),
    );
    await expect(fetchSeries("x", "13112")).resolves.toEqual([
      { year: 2018, value: 9.64 },
      { year: 2023, value: 10.88 },
    ]);
  });

  it("値が「-」など数値でない年は除く", async () => {
    stubFetch(() =>
      dataResponse([
        ["2008CY00", "611300"],
        ["2009CY00", "-"],
      ]),
    );
    await expect(fetchSeries("x", "13112")).resolves.toEqual([
      { year: 2008, value: 611300 },
    ]);
  });

  it("データが無ければ空配列", async () => {
    stubFetch(() => dataResponse([]));
    await expect(fetchSeries("x", "13112")).resolves.toEqual([]);
  });

  it("通信に失敗しても例外を投げず空配列", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(fetchSeries("x", "13112")).resolves.toEqual([]);
  });
});
