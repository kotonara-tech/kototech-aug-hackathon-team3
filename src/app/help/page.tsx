import Link from "next/link";
import { FALLBACK_POLICY, JUDGMENT_CRITERIA } from "@/lib/advice/criteria";
import { DEFAULT_MODEL } from "@/lib/gemini";
import { ADVICE_SECTIONS } from "@/lib/sections";

export const metadata = {
  title: "判定基準について | 空き家活用アドバイザー",
  description:
    "空き家活用アドバイザーが売却・賃貸・保持をどう判定しているかの説明。",
};

/** 判定に使っている公的統計。src/lib/areaStats.ts の INDICATOR_CODES と対応する */
const DATA_SOURCES = [
  {
    label: "空き家率・空き家数",
    scope: "市区町村",
    survey: "住宅・土地統計調査",
    cycle: "5年ごと",
  },
  {
    label: "総人口・人口増減率",
    scope: "市区町村",
    survey: "国勢調査・推計人口",
    cycle: "5年ごと",
  },
  {
    label: "高齢化率（65歳以上の割合）",
    scope: "市区町村",
    survey: "国勢調査",
    cycle: "5年ごと",
  },
  {
    label: "住宅地の公示地価",
    scope: "都道府県",
    survey: "地価公示",
    cycle: "毎年",
  },
];

const LIMITATIONS = [
  "地価は市区町村単位の公表がなく、都道府県平均を使っています。同じ県内でも実勢は数倍の開きがあります。",
  "空き家率・高齢化率のもとになる調査は5年ごとです。直近の変化は反映されません。",
  "建物の実際の傷み具合、リフォーム履歴、接道や境界の状況は判定に含まれていません。",
  "駅からの距離や生活利便性は、賃貸需要を大きく左右しますが現在は入力項目にありません。",
  "生成AIの文章には誤りが含まれることがあります。金額や制度の記述は必ずご自身でも確認してください。",
];

function Card({
  title,
  testId,
  children,
}: {
  title: string;
  testId?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      data-testid={testId}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h2>
      <div className="mt-4 space-y-3 leading-relaxed text-slate-700">
        {children}
      </div>
    </section>
  );
}

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <p className="text-base font-bold">空き家活用アドバイザー</p>
          <Link
            href="/"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700"
          >
            診断にもどる
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div>
          <p className="text-sm font-bold tracking-widest text-emerald-600">
            HELP
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
            どのように判定しているか
          </h1>
          <p className="mt-3 text-slate-600">
            この診断が「売却・賃貸・保持」をどう選び、何を根拠に文章を書いているかをすべて公開します。
          </p>
        </div>

        <Card title="判定の流れ">
          <ol className="space-y-2">
            {[
              "入力された都道府県・市区町村から、公的統計の地域コードを特定します。",
              "そのエリアの空き家率・人口・地価などの公的統計を取得します。",
              "入力内容と統計、そして下記の判断基準をまとめて生成AIに渡します。",
              "生成AIが「売却・賃貸・保持」を選び、8つのセクションの本文を書きます。",
            ].map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="判定に使っている仕組み" testId="engine-explanation">
          <p>
            判定と文章の作成には Google の生成AI「Gemini」を使っています。既定のモデルは
            <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm">
              {DEFAULT_MODEL}
            </code>
            で、無料枠で利用できるモデルのうち、有料時の単価がもっとも安いものを選んでいます。
          </p>
          <p>
            同じ入力でなるべく同じ結果になるよう、生成時の温度（ばらつき）は 0
            に設定しています。ただし生成AIである以上、結果が完全に一致するとは限りません。
          </p>
          <p className="rounded-xl bg-slate-50 p-4 text-sm">
            <strong className="font-bold">つながらないときは：</strong>{" "}
            APIキーが未設定だったり、生成AIから正しい応答が返らなかった場合は、
            あらかじめ用意した<strong className="font-bold">ルールベース</strong>
            の判定（築年数・構造・種別・空き家率などを点数化する方式）に自動で切り替わります。
            どちらで判定したかは診断結果の上に必ず表示されます。
          </p>
        </Card>

        <Card title="判断基準">
          <p>
            次の観点を生成AIに渡しています。ここに書かれている内容が、そのまま判定の指針です。
          </p>
          <div className="space-y-5 pt-2">
            {JUDGMENT_CRITERIA.map((criterion, index) => (
              <div
                key={criterion.id}
                className="border-l-4 border-emerald-200 pl-4"
              >
                <h3 className="font-bold text-slate-900">
                  {index + 1}. {criterion.title}
                </h3>
                <p className="mt-0.5 text-sm text-slate-500">
                  {criterion.question}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {criterion.points.map((point) => (
                    <li key={point} className="flex gap-2 text-sm">
                      <span aria-hidden="true" className="text-emerald-600">
                        ・
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        <Card title="迷ったときの倒し方" testId="fallback-policy">
          <p>{FALLBACK_POLICY}</p>
          <p className="text-sm text-slate-600">
            入力が少ないほど判定の確度は下がります。詳細入力を埋めるほど、根拠のある判定になります。
          </p>
        </Card>

        <Card title="使っているデータ" testId="data-explanation">
          <p>
            エリアの情報は、総務省統計局の「統計ダッシュボード」から取得しています。
            利用登録が不要な公開APIで、誰でも同じ数字を確認できます。
          </p>
          <div className="overflow-x-auto">
            <table className="mt-2 w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-bold">指標</th>
                  <th className="py-2 pr-4 font-bold">粒度</th>
                  <th className="py-2 pr-4 font-bold">もとの調査</th>
                  <th className="py-2 font-bold">更新</th>
                </tr>
              </thead>
              <tbody>
                {DATA_SOURCES.map((d) => (
                  <tr key={d.label} className="border-b border-slate-100">
                    <td className="py-2 pr-4">{d.label}</td>
                    <td className="py-2 pr-4">
                      <span
                        className={`rounded px-1.5 py-0.5 text-xs font-bold ${
                          d.scope === "都道府県"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {d.scope}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-slate-600">{d.survey}</td>
                    <td className="py-2 text-slate-600">{d.cycle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-slate-600">
            市区町村名を照合できなかった場合やデータが公表されていない場合は、
            <strong className="font-bold">数値を推測で補うことはせず</strong>
            、「取得できませんでした」と表示したうえで入力内容だけで判定します。
          </p>
        </Card>

        <Card title="出力される項目" testId="sections-explanation">
          <ul className="space-y-2">
            {ADVICE_SECTIONS.map((section, index) => (
              <li key={section.id} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="text-sm font-bold tabular-nums text-emerald-600"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>
                  <strong className="font-bold text-slate-900">
                    {section.title}
                  </strong>
                  <span className="ml-2 text-sm text-slate-600">
                    {section.lead}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="この診断の限界" testId="disclaimer">
          <ul className="space-y-2">
            {LIMITATIONS.map((limitation) => (
              <li key={limitation} className="flex gap-2 text-sm">
                <span aria-hidden="true" className="text-amber-600">
                  ⚠
                </span>
                <span>{limitation}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            診断結果はあくまで検討の出発点となる目安です。実際の売買・賃貸のご判断は、
            不動産会社・司法書士・税理士などの
            <strong className="font-bold">専門家</strong>にご相談ください。
          </p>
        </Card>

        <div className="pt-2 text-center">
          <Link
            href="/"
            className="inline-block rounded-2xl bg-emerald-600 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
          >
            診断をはじめる
          </Link>
        </div>
      </main>
    </div>
  );
}
