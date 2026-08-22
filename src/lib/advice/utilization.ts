import type { AreaStats } from "../areaStats";
import type { AdviceRequestDetail } from "../types";

/**
 * 「活用」の具体案カタログ。
 *
 * 「活用しましょう」だけでは所有者は動けないので、
 * 用途・必要な手続き・初期費用・収入の考え方・注意点まで具体で持つ。
 * Gemini にもこのカタログを渡し、ここに無い用途を創作させない。
 */

export type Utilization = {
  id: string;
  /** 用途の名前 */
  name: string;
  /** 一行の説明 */
  summary: string;
  /** 必要な手続き・許認可 */
  permits: string[];
  /** 初期費用の目安 */
  initialCost: string;
  /** 収入の考え方 */
  revenue: string;
  /** 先に知っておくべき注意点 */
  caution: string;
  /** 手軽さ。同点のときは手軽な案を先に出す（1=すぐ試せる〜5=事業に近い） */
  effort: 1 | 2 | 3 | 4 | 5;
  /** この案が向く条件。合致した数だけ加点する */
  fit: (detail: AdviceRequestDetail, area: AreaStats | null) => number;
};

/** 未入力は「条件を満たさない」ではなく「判断材料なし」として 0 点にする */
const years = (d: AdviceRequestDetail) => d.built_years;
const tsubo = (d: AdviceRequestDetail) => d.tsubo;
const population = (a: AreaStats | null) => a?.population?.value;
const aging = (a: AreaStats | null) => a?.agingRate?.value;

export const UTILIZATIONS: Utilization[] = [
  {
    id: "kominka",
    name: "古民家宿・農泊",
    summary:
      "一棟貸しの宿として使う。和室・土間・庭といった古さがそのまま価値になる。",
    permits: [
      "旅館業法の簡易宿所営業許可（保健所）",
      "消防用設備の設置と消防法令適合通知書",
      "延床200㎡超なら用途変更の建築確認",
    ],
    initialCost: "300万〜1,500万円（水回り・耐震・消防設備が中心）",
    revenue: "1棟1泊2万〜5万円。稼働率20〜40%で見込むのが現実的",
    caution:
      "予約対応と清掃に人手が要る。運営代行に任せると売上の20〜30%が手数料になる。",
    effort: 4,
    fit: (d, a) => {
      let s = 0;
      const y = years(d);
      if (y !== undefined && y >= 40) s += 2;
      if (d.structure === "木造") s += 1;
      if (d.property_type === "戸建て") s += 1;
      const t = tsubo(d);
      if (t !== undefined && t >= 40) s += 1;
      const pop = population(a);
      if (pop !== undefined && pop < 100000) s += 1; // 観光地型の小規模自治体
      return s;
    },
  },
  {
    id: "minpaku",
    name: "民泊（住宅宿泊事業）",
    summary: "届出だけで始められる。年180日の上限内で貸す。",
    permits: [
      "住宅宿泊事業法の届出（都道府県・保健所設置市）",
      "自治体の上乗せ条例（営業日数・区域の制限）の確認",
      "消防用設備の確認",
    ],
    initialCost: "100万〜400万円（家具・寝具・鍵・清掃導線）",
    revenue: "1泊8千〜2万円。年180日が上限なので売上の頭は決まっている",
    caution:
      "営業日数や区域を条例で制限している自治体がある。着手前に必ず窓口で確認すること。",
    effort: 3,
    fit: (d, a) => {
      let s = 0;
      const y = years(d);
      if (y !== undefined && y < 40) s += 1;
      const pop = population(a);
      if (pop !== undefined && pop >= 150000) s += 2;
      else if (pop !== undefined && pop >= 50000) s += 1;
      if (d.property_type === "マンション・区分") s += 1;
      if (d.property_type === "戸建て") s += 1;
      return s;
    },
  },
  {
    id: "tenpo",
    name: "店舗・カフェ・工房として貸す",
    summary:
      "住居ではなく事業者に貸す。現状渡しにすれば内装費は借主が負担する。",
    permits: [
      "住宅からの用途変更（延床200㎡超は建築確認）",
      "飲食なら保健所の営業許可",
      "用途地域の確認（住居専用地域では制限がある）",
    ],
    initialCost: "現状渡し・スケルトン貸しなら数十万円から",
    revenue: "住居より坪単価は高いが、空室期間も長くなりやすい",
    caution:
      "借主の設備投資が大きいぶん、長期契約になりやすい反面、途中解約時の原状回復で揉めやすい。契約書を専門家に見てもらうこと。",
    effort: 3,
    fit: (d) => {
      let s = 0;
      if (d.property_type === "店舗・事務所") s += 4;
      if (d.property_type === "併用住宅") s += 3;
      if (d.floors === "平屋") s += 1;
      const t = tsubo(d);
      if (t !== undefined && t >= 25) s += 1;
      return s;
    },
  },
  {
    id: "office",
    name: "サテライトオフィス・コワーキング",
    summary: "法人に貸す。住居用より契約が安定しやすい。",
    permits: [
      "事務所への用途変更（小規模なら不要な場合もある）",
      "用途地域の確認",
      "光回線の引き込み可否の確認",
    ],
    initialCost: "200万〜800万円（通信・空調・区画）",
    revenue: "法人契約は長期・安定。地方移転の補助金が使える場合がある",
    caution:
      "需要は立地に強く依存する。まず自治体の企業誘致担当に引き合いの有無を聞くのが早い。",
    effort: 4,
    fit: (d, a) => {
      let s = 0;
      const y = years(d);
      if (y !== undefined && y < 35) s += 1;
      const pop = population(a);
      if (pop !== undefined && pop >= 50000) s += 1;
      if (d.property_type === "店舗・事務所") s += 2;
      const t = tsubo(d);
      if (t !== undefined && t >= 30) s += 1;
      return s;
    },
  },
  {
    id: "share",
    name: "シェアハウス・下宿",
    summary: "部屋ごとに貸す。1室あたりの家賃は安くても総額は上がる。",
    permits: [
      "寄宿舎への用途変更（規模により建築確認）",
      "消防用設備（自動火災報知設備など）の設置",
      "建築基準法の間仕切り・採光の基準",
    ],
    initialCost: "500万〜1,500万円（水回りの増設と防火対策）",
    revenue: "1室3万〜5万円 × 室数。空室が分散するので収入は安定しやすい",
    caution:
      "用途変更のハードルが高く、消防設備の負担が大きい。着手前に建築士へ相談すること。",
    effort: 5,
    fit: (d, a) => {
      let s = 0;
      const t = tsubo(d);
      if (t !== undefined && t >= 50) s += 2;
      if (d.floors === "2階建て" || d.floors === "3階建て") s += 1;
      const pop = population(a);
      if (pop !== undefined && pop >= 100000) s += 1;
      const ag = aging(a);
      if (ag !== undefined && ag < 30) s += 1;
      return s;
    },
  },
  {
    id: "fukushi",
    name: "福祉施設への転用（事業者に貸す）",
    summary:
      "グループホームや小規模保育の事業者に貸す。自分で運営はしない。",
    permits: [
      "用途変更（規模により建築確認）",
      "事業者側の指定申請（自治体）",
      "消防用設備・バリアフリー基準",
    ],
    initialCost: "500万〜2,000万円（補助制度が使える場合がある）",
    revenue: "事業者との長期賃貸。住居用より賃料も期間も安定しやすい",
    caution:
      "改修費の負担割合を契約前に決めること。事業者が撤退した場合の転用先も考えておく。",
    effort: 5,
    fit: (d, a) => {
      let s = 0;
      if (d.floors === "平屋") s += 2;
      const t = tsubo(d);
      if (t !== undefined && t >= 40) s += 1;
      const ag = aging(a);
      if (ag !== undefined && ag >= 30) s += 1;
      const pop = population(a);
      if (pop !== undefined && pop >= 30000) s += 1;
      return s;
    },
  },
  {
    id: "community",
    name: "地域の交流拠点・居場所づくり",
    summary:
      "子ども食堂、高齢者サロン、集会所として地域に使ってもらう。",
    permits: [
      "用途と規模に応じた確認（自治体・社会福祉協議会と協議）",
      "食事を出すなら保健所への相談",
      "改修補助金の要件確認",
    ],
    initialCost: "自治体・民間財団の補助でまかなえる場合がある",
    revenue:
      "収益は基本的に見込まない。維持費と管理の手間を分担するのが目的",
    caution:
      "個人で抱え込まないこと。運営主体（自治会・NPO・社協）を先に決めてから建物の話をする。",
    effort: 3,
    fit: (d, a) => {
      let s = 0;
      const ag = aging(a);
      if (ag !== undefined && ag >= 38) s += 3;
      else if (ag !== undefined && ag >= 32) s += 1;
      const pop = population(a);
      if (pop !== undefined && pop < 30000) s += 1;
      if (d.floors === "平屋") s += 1;
      return s;
    },
  },
  {
    id: "nikyoten",
    name: "二拠点居住・セカンドハウスとして自分で使う",
    summary: "手放さず、月に数日でも自分たちで使う。",
    permits: ["手続きは不要（住民票を移さない場合）"],
    initialCost: "50万〜300万円（最低限の修繕と生活設備）",
    revenue:
      "収入はない。ただし人が出入りするだけで建物の傷みは大きく変わる",
    caution:
      "固定資産税の住宅用地特例は維持される。通える距離かどうかが続くかどうかを決める。",
    effort: 1,
    fit: (d) => {
      let s = 1; // どの物件でも一応検討できる
      const y = years(d);
      if (y !== undefined && y < 50) s += 1;
      if (d.property_type === "戸建て") s += 1;
      return s;
    },
  },
  {
    id: "space",
    name: "撮影・イベントのスペース貸し",
    summary:
      "1日単位で場所だけ貸す。改修せずに始められ、需要の有無を試せる。",
    permits: [
      "原則不要（反復継続して宿泊させると旅館業法にかかる）",
      "近隣への事前説明",
    ],
    initialCost: "ほぼ不要（清掃と最低限の安全確保のみ）",
    revenue: "1日1万〜5万円。稼働は不安定で、これ単体では維持費程度",
    caution:
      "収入は小さいが、リスクも小さい。「使いながら次を考える」ための入口として向く。",
    effort: 1,
    fit: (d) => {
      let s = 1;
      const y = years(d);
      if (y !== undefined && y >= 40) s += 1;
      if (d.structure === "木造") s += 1;
      return s;
    },
  },
  {
    id: "soko",
    name: "保管・資材置場として貸す",
    summary:
      "住むには傷んでいても、モノを置く場所としてなら貸せることがある。",
    permits: [
      "用途変更が必要な場合がある（規模・用途による）",
      "用途地域の確認",
    ],
    initialCost: "低い。現状のまま貸せることもある",
    revenue: "住居用よりかなり低い。固定資産税を賄う程度と考える",
    caution:
      "建物の管理責任は所有者に残る。倒壊の危険がある建物では選べない。",
    effort: 2,
    fit: (d) => {
      let s = 1;
      const y = years(d);
      if (y !== undefined && y >= 45) s += 1;
      if (d.property_type === "戸建て" || d.property_type === "店舗・事務所")
        s += 1;
      return s;
    },
  },
];

/** 返す件数。多すぎると読まれないので絞る */
const MAX_SUGGESTIONS = 4;

/**
 * 物件とエリアの条件に合う活用案を、合う順に返す。
 * 建物がない「土地のみ」には返さない。
 */
export function suggestUtilizations(
  detail: AdviceRequestDetail,
  area: AreaStats | null,
): Utilization[] {
  if (detail.property_type === "土地のみ") return [];

  return UTILIZATIONS.map((u) => ({ u, score: u.fit(detail, area) }))
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        // 点数が高い順。同点なら手軽な方を先に、それも同じならカタログ順
        b.score - a.score ||
        a.u.effort - b.u.effort ||
        UTILIZATIONS.indexOf(a.u) - UTILIZATIONS.indexOf(b.u),
    )
    .slice(0, MAX_SUGGESTIONS)
    .map(({ u }) => u);
}
