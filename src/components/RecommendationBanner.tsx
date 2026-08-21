import type { AdviceResult } from "@/lib/types";

type Recommendation = AdviceResult["recommendation"];

type Props = {
  /** 診断前は null */
  recommendation: Recommendation | null;
};

const OPTIONS: {
  key: Recommendation;
  label: string;
  lead: string;
  /** 選択時の配色 */
  theme: { ring: string; chip: string; text: string; glow: string };
}[] = [
  {
    key: "sell",
    label: "売却",
    lead: "現金化して、維持の負担を手放すのがもっとも合理的です。",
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
    lead: "貸して収入を得ながら、資産として持ち続ける道が有力です。",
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
    lead: "いま動くより、まず情報を集めて判断の材料を増やす段階です。",
    theme: {
      ring: "border-amber-300 bg-gradient-to-br from-amber-50 to-white",
      chip: "bg-amber-600",
      text: "text-amber-700",
      glow: "shadow-amber-100",
    },
  },
];

/** 診断結果の「売却 / 賃貸 / 保持」を結果欄の冒頭に大きく出す */
export function RecommendationBanner({ recommendation }: Props) {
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

      <p
        data-testid="recommendation-lead"
        className="mt-3 text-slate-600 sm:text-lg"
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
                {isSelected ? "これ" : "—"}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-xs text-slate-500">
        判断の根拠は下の「総合診断」に、判定の仕組みは
        <a
          href="/help"
          className="mx-1 font-bold text-emerald-700 underline underline-offset-2"
        >
          判定基準のページ
        </a>
        に載せています。
      </p>
    </section>
  );
}
