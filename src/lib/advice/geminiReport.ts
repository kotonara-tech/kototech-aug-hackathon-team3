import type { AreaStats } from "../areaStats";
import { ADVICE_SECTIONS } from "../sections";
import type { AdviceResult } from "../types";
import { buildDataSourceStatus } from "./report";

const RECOMMENDATIONS = ["sell", "rent", "hold"] as const;

type Recommendation = (typeof RECOMMENDATIONS)[number];

function isRecommendation(value: unknown): value is Recommendation {
  return RECOMMENDATIONS.includes(value as Recommendation);
}

/** 8 セクションがすべて空でない文字列で揃っているか確かめる */
function readSections(value: unknown): Record<string, string> | null {
  if (typeof value !== "object" || value === null) return null;
  const source = value as Record<string, unknown>;

  const sections: Record<string, string> = {};
  for (const { id } of ADVICE_SECTIONS) {
    const text = source[id];
    if (typeof text !== "string" || text.trim() === "") return null;
    sections[id] = text;
  }
  return sections;
}

function readReasons(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((r): r is string => typeof r === "string" && r.trim() !== "")
    : [];
}

/**
 * Gemini が返した JSON を診断結果に変換する。
 * 形が想定と違えば null を返し、呼び出し側でルールベースへ倒す。
 */
export function toAdviceResult(
  raw: unknown,
  area: AreaStats | null,
  model: string,
): AdviceResult | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { recommendation, reasons, sections } = raw as Record<string, unknown>;

  if (!isRecommendation(recommendation)) return null;

  const body = readSections(sections);
  if (!body) return null;

  const grounds = readReasons(reasons);
  if (grounds.length > 0) {
    const list = grounds.map((r) => `・${r}`).join("\n");
    body.summary = `${body.summary}\n\n【判定の根拠】\n${list}`;
  }

  return {
    recommendation,
    sections: body,
    dataSource: buildDataSourceStatus(area),
    engine: { kind: "gemini", model, note: null },
  };
}
