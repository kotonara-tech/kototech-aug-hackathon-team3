import Link from "next/link";
import type { AnalysisEngine } from "@/lib/types";

type Props = {
  /** 診断前は null */
  engine: AnalysisEngine | null;
};

/** どの仕組みで診断したか（Gemini か、フォールバックのルールベースか）を出す */
export function EngineBadge({ engine }: Props) {
  if (!engine) return null;

  const isGemini = engine.kind === "gemini";

  return (
    <section
      data-testid="engine"
      data-kind={engine.kind}
      aria-label="診断に使った仕組み"
      className={`rounded-2xl border px-5 py-4 ${
        isGemini
          ? "border-indigo-200 bg-indigo-50/70"
          : "border-slate-200 bg-slate-50"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs text-white ${
            isGemini ? "bg-indigo-600" : "bg-slate-500"
          }`}
        >
          {isGemini ? "AI 診断" : "ルールベース診断"}
        </span>
        <span className={isGemini ? "text-indigo-900" : "text-slate-700"}>
          {isGemini ? (
            <>
              Gemini が判定しました
              <span className="ml-1.5 font-mono text-xs font-normal text-indigo-700">
                {engine.model}
              </span>
            </>
          ) : (
            "ルールベースで判定しました"
          )}
        </span>
        <Link
          href="/help"
          className="ml-auto text-xs font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
        >
          判定基準について
        </Link>
      </div>

      {engine.note && (
        <p className="mt-2 text-sm text-slate-600">{engine.note}</p>
      )}
    </section>
  );
}
