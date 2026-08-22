import { listIndicators, type AreaStats, type Indicator } from "../areaStats";
import type { AdviceRequest, AdviceResult, DataSourceStatus } from "../types";
import { buildRecommendationBreakdown } from "./breakdown";
import { optionOf, type Recommendation } from "./options";
import { scoreOptions } from "./score";
import { suggestUtilizations } from "./utilization";

const LABEL = (key: Recommendation) => optionOf(key).label;

/** 1 坪 = 3.305785 m2 */
const TSUBO_IN_SQUARE_METERS = 3.305785;
/** 賃料の見立てに使う表面利回りの目安 */
const ASSUMED_YIELD = 0.08;
/** 固定資産税の標準税率 */
const PROPERTY_TAX_RATE = 0.014;
/** 固定資産税評価額は時価の 7 割程度が目安 */
const ASSESSED_RATIO = 0.7;

const SOURCE = "統計ダッシュボード（総務省統計局・利用登録不要の公開API）";
const NO_DATA_NOTE =
  "市区町村名を統計ダッシュボードの地域一覧で照合できなかったか、通信に失敗しました。";

/** 木造戸建ての解体費の坪単価目安（円/坪） */
const DEMOLITION_COST_PER_TSUBO = 45000;

/** 円を「1,234万円」形式にする */
function man(yen: number): string {
  return `${Math.round(yen / 10000).toLocaleString("ja-JP")}万円`;
}

function number(value: number): string {
  return value.toLocaleString("ja-JP");
}

/** 指標を単位付きの表示文字列にする。割合は小数 2 桁までに丸める */
function display(indicator: Indicator): string {
  if (indicator.unit === "%") return `${Number(indicator.value.toFixed(2))}%`;
  if (indicator.unit === "円/㎡") return `${number(indicator.value)}円/㎡`;
  return `${number(Math.round(indicator.value))}${indicator.unit}`;
}

/**
 * 土地の参考価格。都道府県平均の公示地価 × 面積なので、
 * 実勢とは大きくずれうる点を必ず本文側で断る。
 */
function referenceLandPrice(
  request: AdviceRequest,
  area: AreaStats | null,
): number | null {
  const tsubo = request.detail.tsubo;
  const unit = area?.landPrice?.value;
  return tsubo && unit ? tsubo * TSUBO_IN_SQUARE_METERS * unit : null;
}

function summarySection(
  request: AdviceRequest,
  recommendation: Recommendation,
  reasons: string[],
): string {
  const head = `${request.prefecture}${request.city}の物件について、現時点でもっとも有力な選択肢は「${LABEL(recommendation)}」です。`;
  const body =
    reasons.length > 0
      ? reasons.map((r) => `・${r}`).join("\n")
      : "・詳細を入力いただくと、築年数・構造・エリアの統計を踏まえた判定に精度が出ます。";
  return `${head}\n\n【判定の根拠】\n${body}`;
}

function sellSection(request: AdviceRequest, area: AreaStats | null): string {
  const tsubo = request.detail.tsubo;
  const reference = referenceLandPrice(request, area);

  const head = ((): string => {
    if (reference !== null && tsubo !== undefined) {
      const squareMeters = (tsubo * TSUBO_IN_SQUARE_METERS).toFixed(1);
      return `土地の参考価格はおよそ${man(reference)}です（${tsubo}坪 ≒ ${squareMeters}㎡ × 住宅地の公示地価）。ただしこの地価は${request.prefecture}全体の都道府県平均で、同じ県内でも数倍の開きがあります。実際の価格は必ず現地の査定で確かめてください。`;
    }
    return tsubo === undefined
      ? "土地の参考価格を出すには坪数と地価データの両方が必要です。坪数を入力すると概算を表示できます。"
      : "地価データが取得できなかったため、今回は土地の参考価格を出せません。";
  })();

  return `${head}

【売り出しから成約までの流れ】
1. 複数社に査定を依頼し、価格の根拠を比べる（1〜2週間）
2. 媒介契約を結び、売り出し価格を決める（1週間）
3. 内見対応・価格交渉（1〜3か月が目安）
4. 売買契約 → 引き渡し（1〜2か月）

【売却が向いているケース】
・建物の資産価値が残っておらず、維持費だけが出ていく
・相続人が複数いて、現金化して分けたい
・遠方に住んでいて管理に通えない`;
}

function rentSection(request: AdviceRequest, area: AreaStats | null): string {
  const reference = referenceLandPrice(request, area);
  const head =
    reference !== null
      ? `土地の参考価格から表面利回り${Math.round(ASSUMED_YIELD * 100)}%で逆算すると、月額賃料の目安はおよそ${man((reference * ASSUMED_YIELD) / 12)}です。建物の価値を含まない粗い試算なので、必ず地元の募集事例と突き合わせてください。`
      : "賃料の目安は、坪数と地価データが揃うと試算できます。";

  const years = request.detail.built_years;
  const renovation =
    years === undefined
      ? "貸し出す前に、水回り・屋根・外壁の状態を確認してください。"
      : years >= 30
        ? `築${years}年だと、水回りの交換・内装の一新でおおむね300万〜700万円の改修費を見込みます。回収に何年かかるかを先に計算してください。`
        : years >= 15
          ? `築${years}年なら、クロス張り替えとハウスクリーニング中心（50万〜150万円程度）で貸し出せる可能性があります。`
          : `築${years}年と築浅で、原状回復程度の費用で貸し出せる見込みです。`;

  const demand = area?.vacancyRate
    ? `・${area.region.name}の空き家率は${area.vacancyRate.value}%（${area.vacancyRate.year}年）。この数字が高いほど空室期間は長引きます`
    : "・空き家率のデータが取れていないため、需要は地元の管理会社に直接ご確認ください";

  return `${head}

【必要なリフォーム】
${renovation}

【入居付けの見通し】
${demand}
・空室期間・管理料（賃料の5%前後）・原状回復費を差し引いた手残りで判断してください
・借主が付くと売却時の選択肢が狭まる点（オーナーチェンジ前提になる）も踏まえて決めます`;
}

function holdSection(request: AdviceRequest, area: AreaStats | null): string {
  const reference = referenceLandPrice(request, area);
  const tax =
    reference !== null
      ? `固定資産税は年およそ${man(reference * ASSESSED_RATIO * PROPERTY_TAX_RATE)}が目安です（評価額を参考価格の${Math.round(ASSESSED_RATIO * 100)}%、税率${PROPERTY_TAX_RATE * 100}%として試算。住宅用地の特例が効く場合はこれより下がります）。`
      : "固定資産税は、課税明細書の「課税標準額」に税率1.4%を掛けた額が目安です。";

  const change = area?.populationChange;
  const trend = change
    ? `・${area.region.name}の人口は直近の調査間で${change.value.toFixed(1)}%動いています。${
        change.value < 0
          ? "減少が続くエリアでは、待つほど買い手・借り手は減ります"
          : "人口が保たれているうちは、慌てて手放す必要は薄いエリアです"
      }\n`
    : "";

  return `${tax}

【保有を続ける場合にかかるもの】
・固定資産税・都市計画税（毎年）
・草刈り、通風、通水などの維持管理（外注すると年5万〜15万円程度）
・火災保険（空き家は保険料が上がる、または加入できないことがあります）

【将来の出口】
${trend}・相続予定者と、誰がいつ引き継ぐのかを先に決めておく
・「あと3年で判断する」など期限を切らないと、傷んで選択肢が減ります
・建物を解体すると住宅用地の特例が外れ、固定資産税が上がる点に注意してください`;
}


function utilizeSection(request: AdviceRequest, area: AreaStats | null): string {
  const candidates = suggestUtilizations(request.detail, area);

  if (candidates.length === 0) {
    return `建物がないため、住まい以外の使い道という選択肢はありません。

土地としての活用（駐車場、資材置場、太陽光、貸農園など）は「解体という選択」に記載しています。`;
  }

  const blocks = candidates.map(
    (u) => `■ ${u.name}
${u.summary}
・必要な手続き：${u.permits.join(" / ")}
・初期費用の目安：${u.initialCost}
・収入の考え方：${u.revenue}
・注意点：${u.caution}`,
  );

  return `住まいとして貸すのが難しくても、別の用途なら使い道が残っていることがあります。入力された条件から、次の${candidates.length}つが候補になります。

${blocks.join("\n\n")}

【共通して先に確認すること】
・用途地域（住居専用地域では店舗・宿泊に制限があります）
・延床200㎡を超える用途変更は建築確認が必要です
・消防用設備の要否（不特定多数が入る用途では負担が大きくなります）
・自治体に改修補助や活用補助がないか（空き家担当窓口へ）`;
}

function transferSection(request: AdviceRequest, area: AreaStats | null): string {
  const thin = area?.population && area.population.value < 15000;
  const head = thin
    ? `${area?.region.name}の人口は${number(Math.round(area!.population!.value))}人です。この規模では通常の売買・賃貸の市場が成立しないことがあり、「いくらで売るか」より「誰に引き受けてもらうか」を考えた方が前に進みます。`
    : "売却も賃貸も決まらない状態が続くなら、価格にこだわらず引き受け手を探す方法があります。";

  return `${head}

【引き受け手の探し方】
■ 空き家バンクに登録する
市区町村が運営する掲示板です。登録は無料で、移住希望者が見ています。自治体によっては、成約時に改修費や家財撤去費の補助が出ます。

■ 隣地の所有者に声をかける
最も成約しやすい相手です。隣地と一体になることで土地の価値が上がるため、市場価格が付かない土地でも引き取ってもらえることがあります。

■ 自治体・NPO・地域団体に寄付する
受け入れには条件があり、断られることも多いのが実情です。まず市区町村の空き家担当窓口に相談してください。

■ 無償譲渡・マッチングサイトを使う
「0円物件」として掲載する方法です。譲渡でも所有権移転登記の費用（数万円〜）と、受け取る側に不動産取得税・贈与税がかかる場合があります。

■ 相続土地国庫帰属制度を使う（土地のみ）
相続した土地を国に引き取ってもらう制度です。建物があると使えず、更地にする必要があります。負担金（原則20万円〜）と審査手数料がかかります。

【注意】
・譲渡でも契約書は必ず作ること。引き渡し後の建物の不具合について、責任の範囲を明記します
・「タダでも引き取ってもらえない」ことは実際にあります。その場合は解体を含めて検討してください`;
}

function demolishSection(request: AdviceRequest, area: AreaStats | null): string {
  const tsubo = request.detail.tsubo;
  const wooden = request.detail.structure === "木造";
  const estimate =
    tsubo !== undefined
      ? `${tsubo}坪の${wooden ? "木造" : ""}建物なら、解体費はおよそ${man(tsubo * DEMOLITION_COST_PER_TSUBO)}が目安です（坪${number(DEMOLITION_COST_PER_TSUBO)}円で試算。木造以外、前面道路が狭い、アスベストがある場合は上振れします）。`
      : "解体費は木造戸建てで坪4万〜6万円が目安です。坪数を入力すると概算を表示できます。";

  const taxWarning = `【固定資産税が上がる点に注意】
建物を壊すと住宅用地の特例が外れ、土地の固定資産税が最大6倍になります。ただし「特定空家」「管理不全空家」に指定された場合も同じく特例が外れるため、傷んだ建物を放置しても結局は同じ負担になります。`;

  const afterUse = `【更地にしたあとの使い道】
・土地として売る（建物付きより買い手の幅が広がります）
・月極駐車場（舗装費が別途50万〜100万円程度）
・資材置場・トランクルーム用地として貸す
・貸農園、地域の広場として自治体・団体に貸す
・相続土地国庫帰属制度の申請（更地であることが条件のひとつです）`;

  const subsidy = `【補助金を先に確認すること】
多くの市区町村に老朽危険空家の除却補助があります（工事費の2分の1・上限50万〜100万円程度が一般的）。${area ? `${area.region.name}の空き家担当窓口` : "市区町村の空き家担当窓口"}に、着工前に必ず確認してください。着工後の申請は認められないのが通例です。`;

  return `${estimate}

${taxWarning}

${subsidy}

${afterUse}`;
}

function marketSection(request: AdviceRequest, area: AreaStats | null): string {
  if (!area) {
    return `${request.city}のオープンデータを取得できませんでした。

${NO_DATA_NOTE}

エリアの相場や需要は、地元の不動産会社の査定や、市区町村の空き家担当窓口でご確認ください。`;
  }

  const lines = listIndicators(area).map((i) => {
    const scope = i.scope === "prefecture" ? "（都道府県単位の値）" : "";
    return `・${i.label}：${display(i)}（${i.year}年）${scope}`;
  });

  return `${request.prefecture}${area.region.name}の統計です。

${lines.join("\n")}

出典：${SOURCE}`;
}

function costSection(request: AdviceRequest, area: AreaStats | null): string {
  const reference = referenceLandPrice(request, area);
  const capitalGain =
    reference !== null
      ? `売却益が出た場合、所有期間5年超なら約20%、5年以下なら約39%の譲渡所得税がかかります。相続した空き家は「被相続人の居住用財産に係る3,000万円特別控除」を使える場合があり、${man(reference)}規模の売却では効果が大きい制度です。`
      : "売却益には、所有期間5年超で約20%、5年以下で約39%の譲渡所得税がかかります。相続した空き家には3,000万円特別控除の特例がある場合があります。";

  return `【売却する場合】
${capitalGain}
・仲介手数料：売買価格の3%+6万円+消費税が上限
・印紙税、抵当権抹消費用、測量費（境界未確定なら数十万円）

【賃貸に出す場合】
・賃料収入は不動産所得として課税されます（減価償却費・修繕費は経費）
・管理委託料：賃料の5%前後
・原状回復費・空室期間の負担は貸主持ちです

【保有し続ける場合】
・固定資産税・都市計画税が毎年かかります
・住宅用地の特例で最大1/6に軽減されますが、「特定空家」に指定されると外れます`;
}

function riskSection(request: AdviceRequest, area: AreaStats | null): string {
  const years = request.detail.built_years;
  const aged =
    years !== undefined && years >= 30
      ? `築${years}年という築年数は、屋根・外壁・給排水の劣化が表面化しやすい時期です。放置すると解体費（木造戸建てで150万〜300万円程度）だけが増えていきます。`
      : "定期的な通風・通水をしないと、短期間でも室内の傷みが進みます。";

  const vacant = area?.vacantHomes;
  const supply = vacant
    ? `

【エリアの供給状況】
${area.region.name}には空き家が${number(Math.round(vacant.value))}戸あります（${vacant.year}年）。同じ条件の物件が多いほど、売るにも貸すにも競合します。`
    : "";

  return `【特定空家・管理不全空家の指定】
空家等対策特別措置法により、倒壊のおそれや衛生上の問題がある空き家は「特定空家」に指定されることがあります。指定を受けると住宅用地の特例が外れて固定資産税が最大6倍になり、最終的には行政代執行による解体費用を請求される可能性があります。2023年の法改正で、その手前の「管理不全空家」の段階でも特例が外れるようになりました。

【老朽化】
${aged}

【近隣トラブル】
・草木の越境、害虫、不法投棄、放火は空き家で頻発します
・火災保険が空き家扱いになると保険料が上がる、または引き受け不可になることがあります

【権利関係】
・相続登記は2024年4月から義務化されています（正当な理由なく3年以内に登記しないと過料の対象）
・共有名義の場合、売却には共有者全員の同意が必要です${supply}`;
}

function nextSection(recommendation: Recommendation): string {
  const plans: Record<Recommendation, string[]> = {
    utilize: [
      "用途地域を市区町村の都市計画担当窓口で確認する",
      "候補の用途に必要な許認可を、保健所・消防署に電話で確認する",
      "改修費の概算見積もりを2社から取る",
      "自治体に活用補助・改修補助がないか空き家担当窓口で聞く",
      "小さく試せる使い方（スペース貸しなど）から始めて需要を確かめる",
    ],
    transfer: [
      "市区町村の空き家バンクに登録できるか窓口に問い合わせる",
      "隣地の所有者に引き取りの意思がないか打診する",
      "相続登記が済んでいるか確認する（未了なら譲渡できません）",
      "家財の撤去費用の見積もりを取る（補助が出る自治体があります）",
      "譲渡契約書の作り方を司法書士に相談する",
    ],
    demolish: [
      "市区町村の老朽危険空家除却補助の要件と締切を確認する（着工前に必須）",
      "解体業者2〜3社から見積もりを取る（アスベスト調査の要否も確認）",
      "解体後の固定資産税額を資産税課で試算してもらう",
      "更地にしたあとの使い道（売却・駐車場・貸地）を先に決める",
      "建物滅失登記の手続きを確認する（解体後1か月以内）",
    ],
    sell: [
      "固定資産税の課税明細書と登記簿謄本を手元に揃える",
      "相続登記が済んでいるか確認する（未了なら司法書士へ）",
      "地元の不動産会社2〜3社に査定を依頼し、価格の根拠を比べる",
      "境界が確定しているか確認する（未確定なら土地家屋調査士へ）",
      "3,000万円特別控除が使えるか税理士か税務署に確認する",
    ],
    rent: [
      "建物の状態を確認する（屋根・外壁・給排水・シロアリ）",
      "地元の管理会社に、同条件の募集賃料と空室期間を聞く",
      "改修費の見積もりを取り、何年で回収できるか計算する",
      "管理を委託するか自主管理かを決める",
      "火災保険を賃貸用の契約に切り替える",
    ],
    hold: [
      "相続登記と名義を確認する",
      "維持管理の担当者を決める（通風・通水・草刈りの頻度も）",
      "火災保険が空き家でも有効か保険会社に確認する",
      "自治体の空き家バンク・補助金制度を調べる",
      "「いつまでに判断するか」の期限を決めて家族と共有する",
    ],
  };

  const checklist = plans[recommendation].map((v) => `□ ${v}`).join("\n");

  return `判定は「${LABEL(recommendation)}」でした。次の順で進めてください。

${checklist}

【相談先】
・売買・賃貸の相場 → 地元の不動産会社
・登記・相続 → 司法書士
・税金 → 税理士、または管轄の税務署
・補助金・空き家バンク → 市区町村の空き家担当窓口
・無料相談 → 全国空き家相談士協会、各自治体の空き家相談会`;
}

/** オープンデータの取得状況を、そのまま画面に出せる形にまとめる */
export function buildDataSourceStatus(area: AreaStats | null): DataSourceStatus {
  if (!area) {
    return {
      available: false,
      source: SOURCE,
      region: null,
      indicators: [],
      note: NO_DATA_NOTE,
    };
  }

  const indicators = listIndicators(area).map((i) => ({
    label: i.label,
    display: display(i),
    year: i.year,
    scope: i.scope,
  }));

  return {
    available: indicators.length > 0,
    source: SOURCE,
    region: area.region,
    indicators,
    note:
      indicators.length === 0
        ? "地域は特定できましたが、この市区町村の指標が公表されていません。"
        : null,
  };
}

/**
 * 入力とエリアのオープンデータから、ルールベースで診断レポートを組み立てる。
 * Gemini を使えないとき（キー未設定・生成失敗）のフォールバックとして使う。
 */
export function buildReport(
  request: AdviceRequest,
  area: AreaStats | null,
  fallbackNote?: string,
): AdviceResult {
  const { recommendation, reasons, scores } = scoreOptions(request.detail, area);

  return {
    recommendation,
    breakdown: buildRecommendationBreakdown(scores),
    sections: {
      summary: summarySection(request, recommendation, reasons),
      sell: sellSection(request, area),
      rent: rentSection(request, area),
      hold: holdSection(request, area),
      utilize: utilizeSection(request, area),
      transfer: transferSection(request, area),
      demolish: demolishSection(request, area),
      market: marketSection(request, area),
      cost: costSection(request, area),
      risk: riskSection(request, area),
      next: nextSection(recommendation),
    },
    dataSource: buildDataSourceStatus(area),
    engine: {
      kind: "rule-based",
      model: null,
      note: fallbackNote ?? null,
    },
  };
}
