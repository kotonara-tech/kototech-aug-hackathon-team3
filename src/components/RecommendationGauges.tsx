import {
  clampScore,
  RECOMMENDATION_LABELS,
  RECOMMENDATION_ORDER,
} from "@/lib/recommendation";
import type { Recommendation, RecommendationScores } from "@/lib/types";

type Props = {
  /** 選択肢ごとのおすすめ度（0〜100） */
  scores: RecommendationScores;
  /** 推奨された選択肢。ゲージを強調する。null なら強調しない */
  recommendation: Recommendation | null;
};

export function RecommendationGauges({ scores, recommendation }: Props) {
  return (
    <ul className="space-y-4">
      {RECOMMENDATION_ORDER.map((key) => {
        const score = clampScore(scores?.[key]);
        const recommended = key === recommendation;
        return (
          <li
            key={key}
            data-testid={`gauge-row-${key}`}
            data-recommended={recommended}
            className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-3"
          >
            <span
              className={`text-sm font-bold ${
                recommended ? "text-emerald-700" : "text-slate-500"
              }`}
            >
              {RECOMMENDATION_LABELS[key]}
            </span>
            <span
              role="meter"
              aria-label={RECOMMENDATION_LABELS[key]}
              aria-valuenow={score}
              aria-valuemin={0}
              aria-valuemax={100}
              className="block h-3 overflow-hidden rounded-full bg-slate-100"
            >
              <span
                data-testid={`gauge-bar-${key}`}
                style={{ width: `${score}%` }}
                className={`block h-full rounded-full transition-[width] duration-500 ${
                  recommended ? "bg-emerald-500" : "bg-slate-300"
                }`}
              />
            </span>
            <span
              className={`text-right text-sm font-bold tabular-nums ${
                recommended ? "text-emerald-700" : "text-slate-500"
              }`}
            >
              {score}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
