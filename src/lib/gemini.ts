/**
 * Gemini API（Google AI）クライアント。
 *
 * サーバー側からのみ呼ぶ（API キーを晒さない）。
 * 生成に失敗しても診断は返したいので、例外は投げず null を返す。
 * 呼び出し側はその場合ルールベース判定へフォールバックする。
 */

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/**
 * 既定のモデル。
 *
 * 無料枠で使えるモデルのうち、有料時の単価がもっとも安いものを選んでいる。
 * （gemini-2.5-flash-lite はさらに安いが、新規ユーザーには提供が終了している）
 */
export const DEFAULT_MODEL = "gemini-3.1-flash-lite";

export function isConfigured(): boolean {
  return (process.env.GEMINI_API_KEY?.trim() ?? "") !== "";
}

export function modelName(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

/** ```json ... ``` で囲まれている場合に中身だけ取り出す */
function stripCodeFence(text: string): string {
  const fenced = text.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : text;
}

function extractText(body: unknown): string | null {
  const candidates = (body as { candidates?: unknown })?.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const parts = (candidates[0] as { content?: { parts?: unknown } })?.content
    ?.parts;
  if (!Array.isArray(parts)) return null;

  const text = (parts[0] as { text?: unknown })?.text;
  return typeof text === "string" ? text : null;
}

/**
 * スキーマに沿った JSON を生成させる。
 * 失敗（キー未設定・HTTP エラー・壊れた JSON・通信断）はすべて null。
 */
export async function generateJson(
  prompt: string,
  responseSchema: unknown,
): Promise<unknown | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const res = await fetch(`${ENDPOINT}/${modelName()}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
          // 思考トークンは課金対象。この用途では不要なので切る
          thinkingConfig: { thinkingBudget: 0 },
          // 同じ入力でなるべく同じ結果になるようにする
          temperature: 0,
        },
      }),
    });
    if (!res.ok) return null;

    const text = extractText(await res.json());
    if (text === null) return null;

    return JSON.parse(stripCodeFence(text));
  } catch {
    return null;
  }
}
