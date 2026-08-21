import { PREFECTURES } from "./prefectures";

/**
 * 都道府県名を全国地方公共団体コードの上2桁（"01"〜"47"）に変換する。
 * PREFECTURES は JIS X 0401 の並び（北海道=01 … 沖縄県=47）なので添字がそのまま使える。
 */
export function toPrefectureCode(name: string): string | null {
  const index = PREFECTURES.indexOf(name as (typeof PREFECTURES)[number]);
  return index === -1 ? null : String(index + 1).padStart(2, "0");
}
