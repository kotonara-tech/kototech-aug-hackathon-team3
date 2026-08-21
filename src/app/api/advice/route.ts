/**
 * 画面から受け取った入力内容を、Python 製の診断 API へ中継する。
 *
 * ブラウザから直接 API を叩かずここを挟むことで、CORS 設定が不要になり、
 * API の URL（`API_BASE_URL`）もサーバー側だけに留まる。
 */

/** 診断 API のパス。`API_BASE_URL` の末尾に付く */
const ADVICE_PATH = "/advice";

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const baseUrl = process.env.API_BASE_URL?.trim();
  if (!baseUrl) {
    return jsonError(
      "API_BASE_URL が未設定です。.env.local に診断 API の URL を定義してください。",
      500,
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("リクエスト本文が JSON として読めません。", 400);
  }

  const url = `${baseUrl.replace(/\/+$/, "")}${ADVICE_PATH}`;

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return jsonError("診断 API に接続できませんでした。", 502);
  }

  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("Content-Type") ?? "application/json",
    },
  });
}
