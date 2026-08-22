import { RecommendationGauges } from "@/components/RecommendationGauges";
import { RECOMMENDATION_LABELS } from "@/lib/recommendation";
import type { AdviceResult } from "@/lib/types";

type Props = {
  result: AdviceResult | null;
};

function Placeholder() {
  return (
    <div
      data-testid="advice-placeholder"
      className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center"
    >
      <p className="text-slate-500">
        条件を入力して診断すると、ここにおすすめの選択肢が表示されます。
      </p>
    </div>
  );
}

export function AdviceOutput({ result }: Props) {
  return (
    <div data-testid="advice-output">
      {result ? (
        <article className="rounded-2xl border border-slate-200 bg-white px-6 py-10 shadow-sm sm:px-10 sm:py-12">
          <p className="text-center text-sm font-bold tracking-widest text-slate-400">
            診断結果
          </p>
          <h2
            className={`mt-3 text-center text-5xl font-bold sm:text-6xl ${
              result.recommendation ? "text-emerald-600" : "text-slate-300"
            }`}
          >
            {result.recommendation
              ? RECOMMENDATION_LABELS[result.recommendation]
              : "—"}
          </h2>
          <p className="mt-3 text-center text-slate-600">
            {result.recommendation
              ? "この空き家におすすめの選択肢です。"
              : "診断結果を取得できませんでした。"}
          </p>
          <div className="mt-8 border-t border-slate-200 pt-8">
            <p className="mb-4 text-sm font-bold tracking-widest text-slate-400">
              おすすめ度
            </p>
            <RecommendationGauges
              scores={result.scores}
              recommendation={result.recommendation}
            />
          </div>

          {result.usage ? (
            <p className="mt-8 border-t border-slate-200 pt-8 leading-relaxed whitespace-pre-wrap text-slate-800">
              {result.usage}
            </p>
          ) : (
            <p
              data-testid="usage-empty"
              className="mt-8 border-t border-slate-200 pt-8 text-slate-400"
            >
              活用方法の情報はまだありません。
            </p>
          )}
        </article>
      ) : (
        <Placeholder />
      )}
    </div>
  );
}
