import type { AdviceRequest, AdviceResult } from "./types";

/**
 * 診断リクエストの送信先。Next.js のルートハンドラを経由して Python API へ届く。
 * API 本体の URL はサーバー側の `API_BASE_URL`（.env）で定義する。
 */
export const ADVICE_ENDPOINT = "/api/advice";

/** エラー応答から表示用のメッセージを取り出す */
async function errorMessage(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof (body as { error: unknown }).error === "string"
    ) {
      return (body as { error: string }).error;
    }
  } catch {
    // JSON でない応答はステータスだけで案内する
  }
  return `診断 API がエラーを返しました（HTTP ${res.status}）`;
}

/** 入力内容を JSON で送信し、診断結果を受け取る */
export async function postAdvice(
  request: AdviceRequest,
  signal?: AbortSignal,
): Promise<AdviceResult> {
  const res = await fetch(ADVICE_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });

  if (!res.ok) throw new Error(await errorMessage(res));

  return (await res.json()) as AdviceResult;
}
