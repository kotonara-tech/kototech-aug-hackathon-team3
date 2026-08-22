import type { Recommendation } from "./types";

/** 推奨アクションを結果画面の見出し文言に変換する */
export const RECOMMENDATION_LABELS: Record<Recommendation, string> = {
  sell: "売却",
  rent: "賃貸",
  hold: "保持",
};

/** ゲージを並べる順番。画面のどこでもこの並びを使う */
export const RECOMMENDATION_ORDER: Recommendation[] = ["sell", "rent", "hold"];

/** API から来たおすすめ度を、ゲージが扱える 0〜100 の整数に正規化する */
export function clampScore(score: number | undefined): number {
  if (typeof score !== "number" || !Number.isFinite(score)) return 0;
  return Math.min(100, Math.max(0, Math.round(score)));
}
