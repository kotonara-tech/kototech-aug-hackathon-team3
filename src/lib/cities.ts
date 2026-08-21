/**
 * 市区町村の候補。
 *
 * TODO: バックエンド（Python API）実装後、`GET /api/cities?prefecture=...`
 * の応答で置き換える。それまでは空のまま＝市区町村セレクトは候補ゼロで表示する。
 */
export const CITIES_BY_PREFECTURE: Record<string, string[]> = {};

export function getCities(prefecture: string): string[] {
  return CITIES_BY_PREFECTURE[prefecture] ?? [];
}
