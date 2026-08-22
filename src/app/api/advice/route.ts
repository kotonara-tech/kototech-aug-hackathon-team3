/**
 * 空き家診断 API。
 *
 * 1. 統計ダッシュボード（総務省統計局）から市区町村の公的統計を取る
 * 2. 入力と統計をプロンプトにまとめ、Gemini に判定とレポート生成をさせる
 * 3. Gemini を使えない／応答が不正なときは、ルールベース判定へフォールバックする
 *
 * どちらで診断したかは engine に載せて画面に出す。
 * 統計が取れなかった場合も数字の捏造はせず、取得状況を dataSource で明示する。
 */
import { toAdviceResult } from "@/lib/advice/geminiReport";
import { buildRecommendationBreakdown } from "@/lib/advice/breakdown";
import { ADVICE_RESPONSE_SCHEMA, buildPrompt } from "@/lib/advice/prompt";
import { buildReport } from "@/lib/advice/report";
import {
  buildAreaStats,
  INDICATOR_CODES,
  type SeriesBundle,
} from "@/lib/areaStats";
import type { AreaStats } from "@/lib/areaStats";
import { fetchSeries, findRegion } from "@/lib/estat";
import { generateJson, isConfigured, modelName } from "@/lib/gemini";
import { toPrefectureCode } from "@/lib/prefectureCode";
import type { AdviceRequest, AdviceRequestDetail } from "@/lib/types";
import { scoreOptions } from "@/lib/advice/score";

/** 都道府県単位でしか公表されていない指標 */
const PREFECTURE_SCOPED: (keyof typeof INDICATOR_CODES)[] = ["landPrice"];

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** リクエスト本文を検証して整える */
function parseRequest(
  body: unknown,
): { request: AdviceRequest; prefectureCode: string } | { error: string } {
  if (typeof body !== "object" || body === null) {
    return { error: "リクエスト本文が不正です。" };
  }
  const { prefecture, city, detail } = body as Record<string, unknown>;

  const prefectureName = asString(prefecture);
  const cityName = asString(city);
  if (prefectureName === "") return { error: "都道府県を選択してください。" };
  if (cityName === "") return { error: "市区町村を入力してください。" };

  const prefectureCode = toPrefectureCode(prefectureName);
  if (prefectureCode === null) {
    return { error: `「${prefectureName}」は都道府県として認識できません。` };
  }

  return {
    request: {
      prefecture: prefectureName,
      city: cityName,
      detail: (typeof detail === "object" && detail !== null
        ? detail
        : {}) as AdviceRequestDetail,
    },
    prefectureCode,
  };
}

/** エリアの統計を取りに行く。地域を照合できなければ null */
async function loadAreaStats(
  prefectureCode: string,
  cityName: string,
): Promise<AreaStats | null> {
  const region = await findRegion(prefectureCode, cityName);
  if (!region) return null;

  const keys = Object.keys(INDICATOR_CODES) as (keyof typeof INDICATOR_CODES)[];
  const series = await Promise.all(
    keys.map((key) =>
      fetchSeries(
        INDICATOR_CODES[key],
        PREFECTURE_SCOPED.includes(key) ? `${prefectureCode}000` : region.code,
      ),
    ),
  );

  return buildAreaStats(
    region,
    Object.fromEntries(
      keys.map((key, i) => [key, series[i]]),
    ) as SeriesBundle,
  );
}

export async function POST(httpRequest: Request) {
  let body: unknown;
  try {
    body = await httpRequest.json();
  } catch {
    return jsonError("リクエスト本文が JSON として読めません。", 400);
  }

  const parsed = parseRequest(body);
  if ("error" in parsed) return jsonError(parsed.error, 400);

  const area = await loadAreaStats(parsed.prefectureCode, parsed.request.city);

  if (!isConfigured()) {
    return Response.json(
      buildReport(
        parsed.request,
        area,
        "GEMINI_API_KEY が未設定のため、ルールベースで判定しました。",
      ),
    );
  }

  const raw = await generateJson(
    buildPrompt(parsed.request, area),
    ADVICE_RESPONSE_SCHEMA,
  );
  const generated = toAdviceResult(raw, area, modelName());
  if (generated) {
    const { scores } = scoreOptions(parsed.request.detail, area);
    return Response.json({
      ...generated,
      breakdown: buildRecommendationBreakdown(scores),
    });
  }

  return Response.json(
    buildReport(
      parsed.request,
      area,
      "Gemini の応答を受け取れなかったため、ルールベースで判定しました。",
    ),
  );
}
