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

/** 推奨アクション（売却 / 賃貸 / 保持） */
export type Recommendation = "sell" | "rent" | "hold";

/** 選択肢ごとのおすすめ度（0〜100）。API から受け取る。 */
export type RecommendationScores = Record<Recommendation, number>;

/** 診断結果。外部の診断 API から受け取る。 */
export type AdviceResult = {
  /** 推奨アクション。結果を得られなかったときは null */
  recommendation: Recommendation | null;
  /** その選択肢を取ったうえで、どう活用するかの説明文 */
  usage: string;
  /** 売却・賃貸・保持それぞれのおすすめ度 */
  scores: RecommendationScores;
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
