import type { DataSourceStatus } from "@/lib/types";

type Props = {
  /** 診断前は null */
  status: DataSourceStatus | null;
};

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.86-9.66a.75.75 0 0 0-1.22-.88l-3.24 4.49-1.72-1.72a.75.75 0 0 0-1.06 1.06l2.34 2.34a.75.75 0 0 0 1.14-.1l3.76-5.19Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
      <path
        fillRule="evenodd"
        d="M8.49 3.17c.67-1.16 2.35-1.16 3.02 0l5.48 9.48c.67 1.16-.17 2.6-1.51 2.6H4.52c-1.34 0-2.18-1.44-1.51-2.6l5.48-9.48ZM10 6.75a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-1.5 0v-3a.75.75 0 0 1 .75-.75Zm0 7.25a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/** オープンデータを取得できたかどうかを画面に出す */
export function DataSourceBadge({ status }: Props) {
  if (!status) return null;

  const { available, region, indicators, note, source } = status;

  return (
    <section
      data-testid="data-source"
      data-available={String(available)}
      aria-label="オープンデータの取得状況"
      className={`rounded-2xl border px-5 py-4 ${
        available
          ? "border-emerald-200 bg-emerald-50/70"
          : "border-amber-200 bg-amber-50/70"
      }`}
    >
      <div
        className={`flex flex-wrap items-center gap-2 text-sm font-bold ${
          available ? "text-emerald-800" : "text-amber-800"
        }`}
      >
        <span className={available ? "text-emerald-600" : "text-amber-600"}>
          {available ? <CheckIcon /> : <WarnIcon />}
        </span>
        {available ? (
          <>
            <span>オープンデータを取得できました</span>
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs text-white">
              {indicators.length}件の指標
            </span>
            {region && (
              <span className="font-normal text-emerald-900">
                対象：{region.name}（地域コード {region.code}）
              </span>
            )}
          </>
        ) : (
          <span>オープンデータを取得できませんでした</span>
        )}
      </div>

      {available ? (
        <dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {indicators.map((indicator) => (
            <div
              key={indicator.label}
              data-testid="data-source-indicator"
              className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-emerald-100 py-1 last:border-b-0"
            >
              <dt className="text-sm text-slate-700">
                {indicator.label}
                {indicator.scope === "prefecture" && (
                  <span className="ml-1.5 rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-600">
                    都道府県単位
                  </span>
                )}
              </dt>
              <dd className="text-sm font-bold tabular-nums text-slate-900">
                {indicator.display}
                <span className="ml-1.5 text-xs font-normal text-slate-500">
                  {indicator.year}年
                </span>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        note && <p className="mt-2 text-sm text-amber-900">{note}</p>
      )}

      <p className="mt-3 text-xs text-slate-500">出典：{source}</p>
    </section>
  );
}
