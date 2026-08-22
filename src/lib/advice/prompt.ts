import { listIndicators, type AreaStats } from "../areaStats";
import { ADVICE_SECTIONS } from "../sections";
import type { AdviceRequest } from "../types";
import { FALLBACK_POLICY, JUDGMENT_CRITERIA } from "./criteria";
import { OPTIONS, RECOMMENDATIONS } from "./options";
import { UTILIZATIONS } from "./utilization";

/** Gemini に返させる JSON の形。全セクションを必須にする */
export const ADVICE_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    recommendation: {
      type: "STRING",
      enum: [...RECOMMENDATIONS] as string[],
    },
    reasons: {
      type: "ARRAY",
      description: "判定の根拠。1つ40〜80字程度で3〜6件",
      items: { type: "STRING" },
    },
    sections: {
      type: "OBJECT",
      properties: Object.fromEntries(
        ADVICE_SECTIONS.map((s) => [
          s.id,
          { type: "STRING", description: `${s.title}：${s.lead}` },
        ]),
      ),
      required: ADVICE_SECTIONS.map((s) => s.id),
    },
  },
  required: ["recommendation", "reasons", "sections"],
} as const satisfies {
  type: string;
  properties: {
    recommendation: { type: string; enum: string[] };
    reasons: unknown;
    sections: { type: string; properties: object; required: string[] };
  };
  required: string[];
};

/** 未入力を「未入力」と書き分ける */
function field(label: string, value: string | number | undefined, unit = "") {
  return value === undefined || value === ""
    ? `- ${label}：未入力`
    : `- ${label}：${value}${unit}`;
}

function inputBlock(request: AdviceRequest): string {
  const d = request.detail;
  return [
    `- 所在地：${request.prefecture}${request.city}`,
    field("坪数", d.tsubo, "坪"),
    field("築年数", d.built_years !== undefined ? `築${d.built_years}` : undefined, "年"),
    field("構造", d.structure),
    field("種別", d.property_type),
    field("階層", d.floors),
    field("駐車場", d.parking),
  ].join("\n");
}

function dataBlock(area: AreaStats | null): string {
  if (!area) {
    return `このエリアの統計は取得できませんでした。

エリアの相場・需要に関する数値は一切わからない状態です。**推測で数値を書かないこと。**
「エリアの相場と動向」のセクションには、データを取得できなかった旨と、
どこで調べられるか（地元の不動産会社、市区町村の空き家担当窓口）を書いてください。`;
  }

  const lines = listIndicators(area).map((i) => {
    const value =
      i.unit === "%"
        ? `${Number(i.value.toFixed(2))}%`
        : i.unit === "円/㎡"
          ? `${i.value.toLocaleString("ja-JP")}円/㎡`
          : `${Math.round(i.value).toLocaleString("ja-JP")}${i.unit}`;
    const scope = i.scope === "prefecture" ? "（都道府県単位の値）" : "";
    return `- ${i.label}：${value}（${i.year}年）${scope}`;
  });

  return `${area.region.name}（地域コード ${area.region.code}）の公的統計です。
出典は統計ダッシュボード（総務省統計局）。**ここに無い数値は推測で書かないこと。**

${lines.join("\n")}`;
}

function criteriaBlock(): string {
  return JUDGMENT_CRITERIA.map((c, i) => {
    const points = c.points.map((p) => `  - ${p}`).join("\n");
    return `${i + 1}. ${c.title}（${c.question}）\n${points}`;
  }).join("\n\n");
}

function optionsBlock(): string {
  return OPTIONS.map(
    (o) => `- ${o.key}（${o.label}）：${o.summary}。${o.when}`,
  ).join("\n");
}

function utilizationBlock(): string {
  return UTILIZATIONS.map(
    (u) => `- ${u.name}：${u.summary}
    手続き：${u.permits.join(" / ")}
    初期費用：${u.initialCost}
    収入：${u.revenue}
    注意：${u.caution}`,
  ).join("\n");
}

function sectionsBlock(): string {
  return ADVICE_SECTIONS.map(
    (s) => `- ${s.id}（${s.title}）：${s.lead}`,
  ).join("\n");
}

/** 入力とオープンデータから、Gemini に投げるプロンプトを組み立てる */
export function buildPrompt(
  request: AdviceRequest,
  area: AreaStats | null,
): string {
  return `あなたは日本の空き家活用に詳しいアドバイザーです。
所有者から相談を受け、次の6つの選択肢からどれが有力かを判定し、診断レポートを書いてください。

# 選択肢
${optionsBlock()}

# 相談内容
${inputBlock(request)}

# エリアの公的統計
${dataBlock(area)}

# 判断基準
以下の観点で総合的に判断してください。

${criteriaBlock()}

${FALLBACK_POLICY}

# 「活用」で挙げてよい用途
utilize セクションでは、次のカタログにある用途の中から、この物件の条件に合うものを3つ程度選んで具体的に書いてください。
**カタログに無い用途を創作しないこと。** 手続き・初期費用・収入・注意点は、ここに書かれた内容を使ってください。

${utilizationBlock()}

# 出力するセクション
sections には次の項目をすべて日本語で書いてください。

${sectionsBlock()}

# 書き方のルール
- 与えられた統計と入力だけを根拠にすること。**架空の取引事例・相場・数値を作らないこと。**
- 金額を試算するときは、計算の前提（何を何倍したか）を必ず本文に書くこと。
- 断定を避けるべきところでは「目安」「概算」と明示すること。
- 税制・法制度に触れるときは、最終判断は専門家に相談するよう促すこと。
- 箇条書きを使ってよい。1セクションは150〜400字程度。選択肢のセクション（sell/rent/utilize/transfer/demolish/hold）は、推奨した選択肢を厚く、それ以外は簡潔に書くこと。
- 敬体（です・ます）で、専門用語には短い説明を添えること。`;
}
