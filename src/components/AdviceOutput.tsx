import { ADVICE_SECTIONS } from "@/lib/sections";
import type { AdviceResult } from "@/lib/types";

type Props = {
  result: AdviceResult | null;
};

function Placeholder() {
  return (
    <div
      data-testid="section-placeholder"
      className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6"
    >
      <div className="space-y-3" aria-hidden="true">
        <div className="h-3 w-11/12 rounded-full bg-slate-200" />
        <div className="h-3 w-9/12 rounded-full bg-slate-200" />
        <div className="h-3 w-10/12 rounded-full bg-slate-200" />
        <div className="h-3 w-6/12 rounded-full bg-slate-200" />
      </div>
      <p className="mt-4 text-sm text-slate-500">
        診断結果はここに表示されます（API 接続後）。
      </p>
    </div>
  );
}

export function AdviceOutput({ result }: Props) {
  return (
    <div data-testid="advice-output" className="space-y-10">
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
        <p className="text-sm font-bold tracking-widest text-slate-400">
          STEP 3
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">診断レポート</h2>
        <p className="mt-1 text-slate-600">
          右の目次から読みたい項目へ移動できます。
        </p>
      </div>

      {ADVICE_SECTIONS.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          aria-labelledby={`${section.id}-heading`}
          className="scroll-mt-24 border-t border-slate-200 pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-baseline gap-3">
            <span
              aria-hidden="true"
              className="text-sm font-bold tabular-nums text-emerald-600"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3
              id={`${section.id}-heading`}
              className="text-xl font-bold text-slate-900 sm:text-2xl"
            >
              {section.title}
            </h3>
          </div>
          <p className="mt-2 mb-4 text-slate-600">{section.lead}</p>

          {result?.sections[section.id] ? (
            <div className="leading-relaxed whitespace-pre-wrap text-slate-800">
              {result.sections[section.id]}
            </div>
          ) : (
            <Placeholder />
          )}
        </section>
      ))}
    </div>
  );
}
