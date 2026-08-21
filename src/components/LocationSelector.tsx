"use client";

import { PREFECTURES } from "@/lib/prefectures";

type Props = {
  prefecture: string;
  city: string;
  cities: string[];
  onPrefectureChange: (value: string) => void;
  onCityChange: (value: string) => void;
};

const selectClass =
  "w-full appearance-none rounded-2xl border-2 border-slate-200 bg-white " +
  "px-5 py-5 pr-12 text-2xl font-semibold text-slate-900 shadow-sm " +
  "transition outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 " +
  "disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 " +
  "sm:text-3xl";

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="pointer-events-none absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function LocationSelector({
  prefecture,
  city,
  cities,
  onPrefectureChange,
  onCityChange,
}: Props) {
  const cityDisabled = prefecture === "";

  return (
    <section
      aria-labelledby="location-heading"
      className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white p-6 shadow-lg shadow-emerald-100/50 sm:p-10"
    >
      <p className="text-sm font-bold tracking-widest text-emerald-600">
        STEP 1
      </p>
      <h2
        id="location-heading"
        className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl"
      >
        空き家のある場所を選ぶ
      </h2>
      <p className="mt-2 text-slate-600">
        まずは都道府県と市区町村を選択してください。ここが診断のいちばんの土台になります。
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div>
          <label
            htmlFor="prefecture"
            className="mb-2 block text-base font-bold text-slate-700"
          >
            都道府県
          </label>
          <div className="relative">
            <select
              id="prefecture"
              className={selectClass}
              value={prefecture}
              onChange={(e) => onPrefectureChange(e.target.value)}
            >
              <option value="">選択してください</option>
              {PREFECTURES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
        </div>

        <div>
          <label
            htmlFor="city"
            className="mb-2 block text-base font-bold text-slate-700"
          >
            市区町村
          </label>
          <div className="relative">
            <select
              id="city"
              className={selectClass}
              value={city}
              disabled={cityDisabled}
              onChange={(e) => onCityChange(e.target.value)}
            >
              <option value="">
                {cityDisabled ? "先に都道府県を選択" : "選択してください"}
              </option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
          {!cityDisabled && cities.length === 0 && (
            <p
              data-testid="city-empty-note"
              className="mt-2 text-sm text-amber-700"
            >
              市区町村の一覧は API 接続後に表示されます（現在は未接続）。
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
