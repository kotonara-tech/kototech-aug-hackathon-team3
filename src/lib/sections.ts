export type AdviceSection = {
  /** アンカー id。目次リンクと本文セクションを結ぶ */
  id: string;
  /** 目次・見出しに出す文言 */
  title: string;
  /** 見出し下の補足 */
  lead: string;
};

export const ADVICE_SECTIONS: AdviceSection[] = [
  {
    id: "summary",
    title: "総合診断",
    lead: "入力された条件から、売却・賃貸・保持のどれが有力かを判定します。",
  },
  {
    id: "sell",
    title: "売却という選択",
    lead: "想定売却価格、売り出しから成約までの流れ、向いているケース。",
  },
  {
    id: "rent",
    title: "賃貸という選択",
    lead: "想定賃料、必要なリフォーム、入居付けの見通し。",
  },
  {
    id: "hold",
    title: "保持という選択",
    lead: "保有し続ける場合の維持費と、将来の出口戦略。",
  },
  {
    id: "utilize",
    title: "活用という選択",
    lead: "住まい以外の使い道。用途ごとの手続き、初期費用、収入の目安。",
  },
  {
    id: "transfer",
    title: "譲渡という選択",
    lead: "空き家バンク、隣地所有者、自治体・NPO。引き受け手の探し方。",
  },
  {
    id: "demolish",
    title: "解体という選択",
    lead: "除却の費用、固定資産税への影響、更地にしたあとの使い道。",
  },
  {
    id: "market",
    title: "エリアの相場と動向",
    lead: "選択した市区町村の取引事例、人口動態、需要の傾向。",
  },
  {
    id: "cost",
    title: "費用・税金シミュレーション",
    lead: "固定資産税、譲渡所得税、管理コストの比較。",
  },
  {
    id: "risk",
    title: "リスクと注意点",
    lead: "特定空家の指定、老朽化、近隣トラブルなどの論点。",
  },
  {
    id: "next",
    title: "次にとるべきアクション",
    lead: "相談先と、着手順のチェックリスト。",
  },
];
