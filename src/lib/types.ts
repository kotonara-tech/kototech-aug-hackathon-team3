import type { Recommendation } from "./advice/options";

/** 詳細入力タブの内容。すべて文字列で保持し、API 送信時に数値へ変換する。 */
export type PropertyDetail = {
  /** 坪数 */
  tsubo: string;
  /** 築年数（年） */
  builtYears: string;
  /** 造り（木造 / 鉄骨造 など） */
  structure: string;
  /** 種別（戸建て / 併用住宅 など） */
  propertyType: string;
  /** 階層（平屋 / 2階建て など） */
  floors: string;
  /** 駐車場の有無 */
  parking: string;
};

export type PropertyDetailField = keyof PropertyDetail;

/** レポートに使ったオープンデータの 1 指標 */
export type DataSourceIndicator = {
  label: string;
  /** 単位付きの表示用文字列（例 "10.88%"） */
  display: string;
  year: number;
  /** 市区町村の値か、都道府県の値か */
  scope: "city" | "prefecture";
};

/** オープンデータを取得できたかどうか。画面に出す */
export type DataSourceStatus = {
  /** 指標を 1 件でも取得できたか */
  available: boolean;
  /** データ提供元 */
  source: string;
  /** 照合できた地域。名前が引けなければ null */
  region: { code: string; name: string } | null;
  /** 取得できた指標 */
  indicators: DataSourceIndicator[];
  /** 取得できなかったときの理由 */
  note: string | null;
};

/** どの仕組みで診断したか。画面に表示する */
export type AnalysisEngine = {
  kind: "gemini" | "rule-based";
  /** 使った生成モデル名。ルールベースのときは null */
  model: string | null;
  /** フォールバックした理由など */
  note: string | null;
};

/** 診断結果。 */
export type AdviceResult = {
  /** 推奨アクション。選択肢の定義は lib/advice/options.ts */
  recommendation: Recommendation;
  /** セクション id をキーにした本文 */
  sections: Record<string, string>;
  /** オープンデータの取得状況 */
  dataSource: DataSourceStatus;
  /** 診断に使った仕組み */
  engine: AnalysisEngine;
};

/** API へ送る詳細項目。未入力の項目はキーごと省く。Python 側に合わせて snake_case。 */
export type AdviceRequestDetail = {
  /** 坪数 */
  tsubo?: number;
  /** 築年数（年） */
  built_years?: number;
  /** 造り */
  structure?: string;
  /** 種別 */
  property_type?: string;
  /** 階層 */
  floors?: string;
  /** 駐車場の有無 */
  parking?: string;
};

/** API へ JSON で送るリクエスト本体。 */
export type AdviceRequest = {
  prefecture: string;
  city: string;
  detail: AdviceRequestDetail;
};
