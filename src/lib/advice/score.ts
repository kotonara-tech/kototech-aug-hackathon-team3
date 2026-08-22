import type { AreaStats } from "../areaStats";
import type { AdviceRequestDetail } from "../types";
import { RECOMMENDATIONS, type Recommendation } from "./options";

export type { Recommendation };

export type Scores = Record<Recommendation, number>;

export type Scoring = {
  recommendation: Recommendation;
  scores: Scores;
  /** 判定の根拠。総合診断セクションにそのまま並べる */
  reasons: string[];
};

/**
 * 同点時の優先順。情報が乏しいほど「まず動かない（保持）」に寄せたいので、
 * 初期値で hold に 1 を置き、同点なら OPTIONS の並び順で先にあるものを選ぶ。
 */
const TIE_BREAK: readonly Recommendation[] = RECOMMENDATIONS;

type Rule = {
  /** 条件に当てはまれば加点内容と根拠を返す */
  apply: (
    detail: AdviceRequestDetail,
    area: AreaStats | null,
  ) => { delta: Partial<Scores>; reason: string } | null;
};

const RULES: Rule[] = [
  {
    apply: ({ built_years: y }) => {
      if (y === undefined) return null;
      if (y >= 40)
        return {
          delta: { sell: 3, hold: -1 },
          reason: `築${y}年で建物の資産価値はほとんど残っておらず、土地としての売却が現実的です。`,
        };
      if (y >= 30)
        return {
          delta: { sell: 2, rent: -1 },
          reason: `築${y}年。賃貸に回すなら相応の改修費を見込む必要があります。`,
        };
      if (y >= 20)
        return {
          delta: { sell: 1, rent: 1 },
          reason: `築${y}年。売却・賃貸のどちらも選択肢に入る築年数です。`,
        };
      return {
        delta: { rent: 3, sell: -1 },
        reason: `築${y}年と築浅で、そのまま貸せる可能性が高い状態です。`,
      };
    },
  },
  {
    apply: ({ structure, built_years: y }) => {
      if (!structure) return null;
      if (structure === "木造" && (y ?? 0) >= 30)
        return {
          delta: { sell: 2, rent: -2 },
          reason: "木造かつ築30年超で、法定耐用年数を超えています。",
        };
      if (structure === "鉄筋コンクリート造" || structure === "重量鉄骨造")
        return {
          delta: { rent: 2, hold: 1 },
          reason: `${structure}は耐用年数が長く、保有・賃貸を続けやすい構造です。`,
        };
      return null;
    },
  },
  {
    apply: ({ property_type: type }) => {
      if (!type) return null;
      if (type === "土地のみ")
        return {
          delta: { sell: 3, rent: -3 },
          reason: "建物がない土地は、貸すより売る方が収益化しやすい資産です。",
        };
      if (type === "マンション・区分")
        return {
          delta: { rent: 2 },
          reason: "区分マンションは管理が手離れしやすく、賃貸に向きます。",
        };
      if (type === "アパート一棟")
        return {
          delta: { rent: 3, sell: -1 },
          reason: "一棟アパートは賃料収入を前提とした資産です。",
        };
      if (type === "店舗・事務所")
        return {
          delta: { hold: 1 },
          reason: "店舗・事務所は用途が限られ、借り手探しに時間がかかります。",
        };
      return null;
    },
  },
  {
    apply: ({ parking }) => {
      if (!parking) return null;
      return parking === "なし"
        ? {
            delta: { rent: -1 },
            reason: "駐車場が無い点は、地方エリアでは入居付けの弱点になります。",
          }
        : {
            delta: { rent: 1 },
            reason: "駐車場があり、賃貸需要を取り込みやすい条件です。",
          };
    },
  },
  {
    apply: ({ tsubo }) => {
      if (tsubo === undefined) return null;
      if (tsubo >= 60)
        return {
          delta: { sell: 1, rent: -1 },
          reason: `${tsubo}坪と広く、借り手が限られる一方で土地としての売却価値は高くなります。`,
        };
      if (tsubo <= 20)
        return {
          delta: { rent: 1 },
          reason: `${tsubo}坪とコンパクトで、単身・少人数世帯の賃貸需要に合います。`,
        };
      return null;
    },
  },
  {
    apply: (_detail, area) => {
      const v = area?.vacancyRate;
      if (!v) return null;
      if (v.value >= 18)
        return {
          delta: { sell: 2, rent: -2 },
          reason: `${area.region.name}の空き家率は${v.value}%（${v.year}年）と全国平均を大きく上回り、借り手・買い手の取り合いになります。`,
        };
      if (v.value >= 13)
        return {
          delta: { sell: 1, rent: -1 },
          reason: `空き家率は${v.value}%（${v.year}年）とやや高く、空室期間は長めに見ておく必要があります。`,
        };
      if (v.value <= 8)
        return {
          delta: { rent: 2 },
          reason: `空き家率は${v.value}%（${v.year}年）と低く、住宅需要が保たれているエリアです。`,
        };
      return {
        delta: {},
        reason: `空き家率は${v.value}%（${v.year}年）で、全国平均並みです。`,
      };
    },
  },
  {
    apply: (_detail, area) => {
      const c = area?.populationChange;
      if (!c) return null;
      const rate = c.value.toFixed(1);
      if (c.value <= -3)
        return {
          delta: { sell: 2, rent: -2, hold: -1 },
          reason: `人口が直近の調査間で${rate}%と減っており、待つほど買い手・借り手は減ります。`,
        };
      if (c.value >= 1)
        return {
          delta: { rent: 2, hold: 1 },
          reason: `人口が${rate}%と増えており、賃貸需要を見込めるエリアです。`,
        };
      return null;
    },
  },
  {
    apply: (_detail, area) => {
      const a = area?.agingRate;
      if (!a || a.value < 35) return null;
      return {
        delta: { sell: 1, rent: -1 },
        reason: `65歳以上の割合が${a.value}%（${a.year}年）と高く、賃貸の主な担い手である現役世代が薄いエリアです。`,
      };
    },
  },
  {
    apply: (_detail, area) => {
      const p = area?.landPrice;
      if (!p) return null;
      const man = Math.round(p.value / 10000).toLocaleString("ja-JP");
      if (p.value >= 150000)
        return {
          delta: { sell: 1 },
          reason: `住宅地の公示地価は都道府県平均で${man}万円/㎡（${p.year}年）と高く、土地としての換金性があります。`,
        };
      if (p.value <= 40000)
        return {
          delta: { sell: -1, hold: 1 },
          reason: `住宅地の公示地価は都道府県平均で${man}万円/㎡（${p.year}年）と低く、急いで売っても手残りは限られます。`,
        };
      return null;
    },
  },
  {
    // 建物がまだ使えるのに住宅需要が薄いときは、住まい以外の使い道を勧める
    apply: (detail, area) => {
      if (detail.property_type === "土地のみ") return null;
      const y = detail.built_years;
      if (y !== undefined && y >= 60) return null; // 解体が先

      let delta = 0;
      const reasons: string[] = [];

      if (
        detail.property_type === "店舗・事務所" ||
        detail.property_type === "併用住宅"
      ) {
        delta += 3;
        reasons.push(`${detail.property_type}はもともと住居以外の用途を想定した建物です`);
      }
      const v = area?.vacancyRate;
      if (v && v.value >= 18) {
        delta += 3;
        reasons.push("住宅としての借り手の取り合いが激しいエリアです");
      } else if (v && v.value >= 13) {
        delta += 1;
        reasons.push("住宅としての借り手はやや探しにくいエリアです");
      }
      const pop = area?.population;
      if (pop && pop.value < 30000) {
        delta += 1;
        reasons.push("人口規模が小さく、住宅の借り手そのものが限られます");
      }
      if (delta === 0) return null;

      return {
        delta: { utilize: delta },
        reason: `${reasons.join("、")}。宿・店舗・地域の拠点など、住まい以外の使い道を検討する価値があります。`,
      };
    },
  },
  {
    // 売っても貸しても成立しない条件が重なったら、引き受け手を探す方向へ
    apply: (_detail, area) => {
      let delta = 0;
      const reasons: string[] = [];

      const pop = area?.population;
      if (pop && pop.value < 5000) {
        delta += 3;
        reasons.push(`人口${Math.round(pop.value).toLocaleString("ja-JP")}人と市場が非常に小さく`);
      } else if (pop && pop.value < 15000) {
        delta += 1;
        reasons.push("人口規模が小さく");
      }
      const price = area?.landPrice;
      if (price && price.value <= 40000) {
        delta += 1;
        reasons.push("地価が低いため売却しても手残りがほとんど無く");
      }
      const v = area?.vacancyRate;
      if (v && v.value >= 20) {
        delta += 1;
        reasons.push("空き家が余っていて買い手・借り手が付きにくく");
      }
      if (delta < 2) return null;

      return {
        delta: { transfer: delta },
        reason: `${reasons.join("、")}、通常の売買・賃貸が成立しにくい条件です。空き家バンクや隣地所有者への譲渡も選択肢になります。`,
      };
    },
  },
  {
    // 建物を残すこと自体がリスクになる段階
    apply: (detail, area) => {
      const y = detail.built_years;
      if (y === undefined) return null;

      let delta = 0;
      const reasons: string[] = [];

      if (y >= 60) {
        delta += 3;
        reasons.push(`築${y}年で、耐震性・倒壊リスクが現実的な水準です`);
      } else if (y >= 50 && detail.structure === "木造") {
        delta += 2;
        reasons.push(`築${y}年の木造で、法定耐用年数を大きく超えています`);
      }
      if (delta === 0) return null;

      const v = area?.vacancyRate;
      if (v && v.value >= 18) {
        delta += 1;
        reasons.push("同じ状態の空き家が多いエリアで、建物付きでは売りにくくなっています");
      }

      // 土地に値が付くなら「解体して売る」で足りる。解体そのものが答えになるのは、
      // 売っても引き取り手が期待できないときだけ。
      const price = area?.landPrice?.value;
      const pop = area?.population?.value;
      const noMarket =
        (price !== undefined && price <= 40000) ||
        (pop !== undefined && pop < 15000);
      const suppressSell = noMarket ? -3 : 0;
      if (noMarket) {
        delta += 2;
        reasons.push("土地にもほとんど値が付かず、建物付きのままでは買い手を探しにくい状況です");
      }

      return {
        delta: { demolish: delta, rent: -2, sell: suppressSell },
        reason: `${reasons.join("。")}。除却して更地にする選択肢を、費用と固定資産税への影響を含めて検討してください。`,
      };
    },
  },
];

/** 入力とエリアのオープンデータから、6つの選択肢のスコアを出して推奨を決める */
export function scoreOptions(
  detail: AdviceRequestDetail,
  area: AreaStats | null,
): Scoring {
  const scores: Scores = {
    sell: 0,
    rent: 0,
    utilize: 0,
    transfer: 0,
    demolish: 0,
    hold: 1,
  };
  const reasons: string[] = [];

  for (const rule of RULES) {
    const hit = rule.apply(detail, area);
    if (!hit) continue;
    for (const [key, value] of Object.entries(hit.delta)) {
      scores[key as Recommendation] += value;
    }
    reasons.push(hit.reason);
  }

  const recommendation = TIE_BREAK.reduce((best, key) =>
    scores[key] > scores[best] ? key : best,
  );

  return { recommendation, scores, reasons };
}
