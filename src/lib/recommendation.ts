import type { Recommendation } from "./types";

/** 推奨アクションを結果画面の見出し文言に変換する */
export const RECOMMENDATION_LABELS: Record<Recommendation, string> = {
  sell: "売却",
  rent: "賃貸",
  hold: "保持",
};
