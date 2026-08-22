import type { RecommendationBreakdown } from "./advice/breakdown";
import type { Recommendation } from "./advice/options";

/** 詳細入力タブの内容。すべて文字列で保持し、API 送信時に数値へ変換する。 */
export type PropertyDetail = {
  /** 坪数 */
  tsubo: string;
  /** 築年数 */
  builtYears: string;
  /** 構造 */
  structure: string;
  /** 物件種別 */
  propertyType: string;
  /** 階数 */
  floors: string;
  /** 駐車場の有無 */
  parking: string;
};

export type PropertyDetailField = keyof PropertyDetail;

/** レポートに使ったオープンデータの 1 指標 */
export type DataSourceIndicator = {
  label: string;
  display: string;
  year: number;
  scope: "city" | "prefecture";
};

/** オープンデータを取得できたかどうかの画面表示用情報 */
export type DataSourceStatus = {
  available: boolean;
  source: string;
  region: { code: string; name: string } | null;
  indicators: DataSourceIndicator[];
  note: string | null;
};

/** どの分析エンジンで診断したかを画面に出す */
export type AnalysisEngine = {
  kind: "gemini" | "rule-based";
  model: string | null;
  note: string | null;
};

/** 診断結果。 */
export type AdviceResult = {
  recommendation: Recommendation;
  sections: Record<string, string>;
  dataSource: DataSourceStatus;
  engine: AnalysisEngine;
  /** 3択のおすすめ度。合計は100 */
  breakdown?: RecommendationBreakdown;
};

/** API に送る詳細情報。入力段階ではキーが 1 つでも空なら省略可能。 */
export type AdviceRequestDetail = {
  tsubo?: number;
  built_years?: number;
  structure?: string;
  property_type?: string;
  floors?: string;
  parking?: string;
};

/** API に JSON で送るリクエスト本体。 */
export type AdviceRequest = {
  prefecture: string;
  city: string;
  detail: AdviceRequestDetail;
};
