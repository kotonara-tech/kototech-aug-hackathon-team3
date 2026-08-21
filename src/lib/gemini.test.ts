import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_MODEL, generateJson, isConfigured, modelName } from "./gemini";

const SCHEMA = {
  type: "OBJECT",
  properties: { answer: { type: "STRING" } },
  required: ["answer"],
};

function geminiResponse(text: string) {
  return Response.json({
    candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }],
  });
}

function stubFetch(response: Response | Promise<never>) {
  const mock = vi.fn().mockReturnValue(Promise.resolve(response));
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("isConfigured", () => {
  it("APIキーがあれば true", () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    expect(isConfigured()).toBe(true);
  });

  it("APIキーが空なら false", () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect(isConfigured()).toBe(false);
  });
});

describe("modelName", () => {
  it("既定は無料枠で使える最安のモデル", () => {
    vi.stubEnv("GEMINI_MODEL", "");
    expect(modelName()).toBe(DEFAULT_MODEL);
    expect(DEFAULT_MODEL).toBe("gemini-3.1-flash-lite");
  });

  it("GEMINI_MODEL で差し替えられる", () => {
    vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
    expect(modelName()).toBe("gemini-3.5-flash-lite");
  });
});

describe("generateJson", () => {
  it("APIキーが無ければ呼びに行かず null", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const mock = stubFetch(geminiResponse("{}"));
    await expect(generateJson("q", SCHEMA)).resolves.toBeNull();
    expect(mock).not.toHaveBeenCalled();
  });

  it("モデルの generateContent を POST する", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubEnv("GEMINI_MODEL", "");
    const mock = stubFetch(geminiResponse('{"answer":"はい"}'));
    await generateJson("しつもん", SCHEMA);

    const [url, init] = mock.mock.calls[0];
    expect(url).toBe(
      `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_MODEL}:generateContent`,
    );
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body).contents[0].parts[0].text).toBe("しつもん");
  });

  it("APIキーはURLではなくヘッダーで送る", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret-key");
    const mock = stubFetch(geminiResponse("{}"));
    await generateJson("q", SCHEMA);

    const [url, init] = mock.mock.calls[0];
    expect(url).not.toContain("secret-key");
    expect(init.headers["x-goog-api-key"]).toBe("secret-key");
  });

  it("JSON を強制し、思考トークンを使わない設定で送る", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    const mock = stubFetch(geminiResponse("{}"));
    await generateJson("q", SCHEMA);

    const config = JSON.parse(mock.mock.calls[0][1].body).generationConfig;
    expect(config.responseMimeType).toBe("application/json");
    expect(config.responseSchema).toEqual(SCHEMA);
    expect(config.thinkingConfig.thinkingBudget).toBe(0);
    expect(config.temperature).toBe(0);
  });

  it("応答の JSON をパースして返す", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    stubFetch(geminiResponse('{"answer":"はい"}'));
    await expect(generateJson("q", SCHEMA)).resolves.toEqual({ answer: "はい" });
  });

  it("コードフェンスで囲まれていても取り出せる", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    stubFetch(geminiResponse('```json\n{"answer":"はい"}\n```'));
    await expect(generateJson("q", SCHEMA)).resolves.toEqual({ answer: "はい" });
  });

  it("HTTP エラーなら例外を投げず null", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    stubFetch(Response.json({ error: { message: "quota" } }, { status: 429 }));
    await expect(generateJson("q", SCHEMA)).resolves.toBeNull();
  });

  it("JSON として壊れていたら null", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    stubFetch(geminiResponse("これはJSONではありません"));
    await expect(generateJson("q", SCHEMA)).resolves.toBeNull();
  });

  it("候補が空でも null", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    stubFetch(Response.json({ candidates: [] }));
    await expect(generateJson("q", SCHEMA)).resolves.toBeNull();
  });

  it("通信に失敗しても例外を投げず null", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(generateJson("q", SCHEMA)).resolves.toBeNull();
  });
});
