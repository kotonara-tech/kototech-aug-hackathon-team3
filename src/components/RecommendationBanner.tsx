import type { AdviceResult } from "@/lib/types";

type Recommendation = AdviceResult["recommendation"];
type Breakdown = NonNullable<AdviceResult["breakdown"]>;

type Props = {
  recommendation: Recommendation | null;
  breakdown?: Breakdown | null;
};

const OPTIONS: {
  key: Recommendation;
  label: string;
  lead: string;
  theme: { ring: string; chip: string; text: string; glow: string };
}[] = [
  {
    key: "sell",
    label: "売却",
    lead: "現金化を優先して、負担を早めに切り替えるのが向いています。",
    theme: {
      ring: "border-emerald-300 bg-gradient-to-br from-emerald-50 to-white",
      chip: "bg-emerald-600",
      text: "text-emerald-700",
      glow: "shadow-emerald-100",
    },
  },
  {
    key: "rent",
    label: "賃貸",
    lead: "手元に残しつつ、収益化を狙うならこの選択肢が有力です。",
    theme: {
      ring: "border-sky-300 bg-gradient-to-br from-sky-50 to-white",
      chip: "bg-sky-600",
      text: "text-sky-700",
      glow: "shadow-sky-100",
    },
  },
  {
    key: "hold",
    label: "保持",
    lead: "急がず、情報を集めてから次の一手を決めたいときに向いています。",
    theme: {
      ring: "border-amber-300 bg-gradient-to-br from-amber-50 to-white",
      chip: "bg-amber-600",
      text: "text-amber-700",
      glow: "shadow-amber-100",
    },
  },
];

const GAUGE_OPTIONS = [
  { key: "sell", label: "売却", tone: "from-emerald-400 to-emerald-600" },
  { key: "rent", label: "賃貸", tone: "from-sky-400 to-sky-600" },
  { key: "hold", label: "保持", tone: "from-amber-400 to-amber-600" },
] as const;

export function RecommendationBanner({ recommendation, breakdown }: Props) {
  if (!recommendation) return null;

  const selected =
    OPTIONS.find((o) => o.key === recommendation) ?? OPTIONS[2];
  const { theme } = selected;

  return (
    <section
      data-testid="recommendation-banner"
      data-recommendation={recommendation}
      aria-label="診断結果"
      className={`rounded-3xl border-2 p-6 shadow-lg sm:p-8 ${theme.ring} ${theme.glow}`}
    >
      <p className="text-sm font-bold tracking-widest text-slate-500">
        診断結果
      </p>

      <h2 className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className={`text-5xl font-black tracking-tight sm:text-7xl ${theme.text}`}
        >
          {selected.label}
        </span>
        <span className="text-xl font-bold text-slate-700 sm:text-2xl">
          がもっとも有力です
        </span>
      </h2>

      {breakdown && (
        <div className="mt-4 rounded-2xl border border-white/70 bg-white/85 p-4 shadow-sm backdrop-blur">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-slate-700">おすすめ度</p>
            <p className="text-xs font-bold text-slate-500">合計 100%</p>
          </div>
          <div className="space-y-3">
            {GAUGE_OPTIONS.map((option) => {
              const value = breakdown[option.key];
              return (
                <div key={option.key} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-slate-800">{option.label}</span>
                    <span className="font-black tabular-nums text-slate-700">
                      {value}%
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${option.tone}`}
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-slate-500">
        活用例: 一番高い選択肢を主軸にしつつ、2番手との差が小さいときは並行検討も有効です。
        売却なら査定、賃貸なら修繕費と想定賃料、保持なら固定費の見直しから始めると次の一手が決めやすくなります。
      </p>

      <p
        data-testid="recommendation-lead"
        className="mt-4 text-slate-600 sm:text-lg"
      >
        {selected.lead}
      </p>

      <ul className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {OPTIONS.map((option) => {
          const isSelected = option.key === recommendation;
          return (
            <li
              key={option.key}
              data-testid="recommendation-option"
              data-selected={String(isSelected)}
              className={`rounded-2xl px-3 py-3 text-center transition ${
                isSelected
                  ? `${theme.chip} text-white shadow-md`
                  : "bg-white/70 text-slate-400 ring-1 ring-slate-200"
              }`}
            >
              <span className="block text-lg font-bold sm:text-xl">
                {option.label}
              </span>
              <span
                className={`mt-0.5 block text-[11px] font-bold tracking-wider ${
                  isSelected ? "text-white/80" : "text-slate-400"
                }`}
              >
                {isSelected ? "これ" : "."}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-xs text-slate-500">
        診断結果は目安です。詳細は
        <a
          href="/help"
          className="mx-1 font-bold text-emerald-700 underline underline-offset-2"
        >
          解説ページ
        </a>
        もご確認ください。
      </p>
    </section>
  );
}
