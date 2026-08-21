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

/** 診断結果。バックエンド（Python API）実装後に本体が入る。 */
export type AdviceResult = {
  /** 推奨アクション（売却 / 賃貸 / 保持） */
  recommendation: "sell" | "rent" | "hold";
  /** セクション id をキーにした本文 */
  sections: Record<string, string>;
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
