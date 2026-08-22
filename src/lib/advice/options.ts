/**
 * 空き家の「出口」の選択肢。
 *
 * 判定（score.ts）・レポート本文（report.ts）・プロンプト（prompt.ts）・
 * 結果画面（RecommendationBanner）・ヘルプページが、すべてこの定義を参照する。
 */

export const RECOMMENDATIONS = [
  "sell",
  "rent",
  "utilize",
  "transfer",
  "demolish",
  "hold",
] as const;

export type Recommendation = (typeof RECOMMENDATIONS)[number];

export type OptionDefinition = {
  key: Recommendation;
  /** 「売却」など短い名前 */
  label: string;
  /** 一行の説明 */
  summary: string;
  /** 結果画面の見出し下に出す一文 */
  lead: string;
  /** どういうときに選ばれるか（ヘルプページ用） */
  when: string;
};

export const OPTIONS: OptionDefinition[] = [
  {
    key: "sell",
    label: "売却",
    summary: "現状のまま買い手に売る",
    lead: "現金化して、維持の負担を手放すのがもっとも合理的です。",
    when: "建物の価値が残っていない一方で土地に需要があり、早く手を離したいとき。",
  },
  {
    key: "rent",
    label: "賃貸",
    summary: "住居として貸して家賃を得る",
    lead: "貸して収入を得ながら、資産として持ち続ける道が有力です。",
    when: "そのまま住める状態で、エリアに住宅需要が残っているとき。",
  },
  {
    key: "utilize",
    label: "活用",
    summary: "住居以外の用途で使う・貸す",
    lead: "住まいとしてではなく、別の用途で価値を生ませる道があります。",
    when: "住宅としての需要は薄いが、建物や立地に別の使い道があるとき。",
  },
  {
    key: "transfer",
    label: "譲渡",
    summary: "無償・格安で引き受け手に渡す",
    lead: "採算を追うより、引き受けてくれる相手を探す段階です。",
    when: "売却も賃貸も成立せず、持ち続けるほど負担だけが増えるとき。",
  },
  {
    key: "demolish",
    label: "解体",
    summary: "建物を除却して更地にする",
    lead: "建物を残すこと自体がリスクになっています。",
    when: "老朽化が進み、倒壊や特定空家指定のリスクが現実的なとき。",
  },
  {
    key: "hold",
    label: "保持",
    summary: "手を入れず持ち続ける",
    lead: "いま動くより、まず情報を集めて判断の材料を増やす段階です。",
    when: "情報が足りず、どの選択肢にも決め手を欠くとき。",
  },
];

const BY_KEY = new Map(OPTIONS.map((o) => [o.key, o]));

export function optionOf(key: Recommendation): OptionDefinition {
  const option = BY_KEY.get(key);
  if (!option) throw new Error(`未知の選択肢: ${key}`);
  return option;
}

export function isRecommendation(value: unknown): value is Recommendation {
  return RECOMMENDATIONS.includes(value as Recommendation);
}
