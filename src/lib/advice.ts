import type { AdviceResult } from "./types";

/**
 * 診断 API から結果を得られなかったときに表示する空データ。
 * 画面を空白にせず、結果欄の枠だけを出して状況を伝える。
 */
export const EMPTY_ADVICE_RESULT: AdviceResult = {
  recommendation: null,
  usage: "",
  scores: { sell: 0, rent: 0, hold: 0 },
};
