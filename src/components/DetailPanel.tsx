"use client";

import { useId, useState } from "react";
import type { PropertyDetail, PropertyDetailField } from "@/lib/types";

type Props = {
  value: PropertyDetail;
  onChange: (field: PropertyDetailField, value: string) => void;
};

const STRUCTURES = ["木造", "軽量鉄骨造", "重量鉄骨造", "鉄筋コンクリート造", "その他"];
const PROPERTY_TYPES = ["戸建て", "併用住宅", "マンション・区分", "アパート一棟", "店舗・事務所", "土地のみ"];
const FLOORS = ["平屋", "2階建て", "3階建て", "4階建て以上"];
const PARKING = ["あり（1台）", "あり（2台以上）", "なし"];

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 " +
  "outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100";

const labelClass = "mb-1.5 block text-sm font-bold text-slate-700";

export function DetailPanel({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-slate-50"
        >
          <span className="flex items-center gap-3">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold tracking-widest text-slate-500">
              STEP 2
            </span>
            <span className="text-lg font-bold text-slate-900">
              詳細入力
              <span className="ml-2 text-sm font-normal text-slate-500">
                （任意・精度が上がります）
              </span>
            </span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </h2>

      {open && (
        <div
          id={panelId}
          className="grid gap-5 border-t border-slate-100 bg-slate-50/60 px-6 py-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label htmlFor="tsubo" className={labelClass}>
              坪数
            </label>
            <div className="relative">
              <input
                id="tsubo"
                type="number"
                inputMode="decimal"
                min={0}
                placeholder="例）35"
                className={`${fieldClass} pr-12`}
                value={value.tsubo}
                onChange={(e) => onChange("tsubo", e.target.value)}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                坪
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="builtYears" className={labelClass}>
              築年数
            </label>
            <div className="relative">
              <input
                id="builtYears"
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="例）40"
                className={`${fieldClass} pr-12`}
                value={value.builtYears}
                onChange={(e) => onChange("builtYears", e.target.value)}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                年
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="structure" className={labelClass}>
              造り
            </label>
            <select
              id="structure"
              className={fieldClass}
              value={value.structure}
              onChange={(e) => onChange("structure", e.target.value)}
            >
              <option value="">選択してください</option>
              {STRUCTURES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="propertyType" className={labelClass}>
              種別
            </label>
            <select
              id="propertyType"
              className={fieldClass}
              value={value.propertyType}
              onChange={(e) => onChange("propertyType", e.target.value)}
            >
              <option value="">選択してください</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="floors" className={labelClass}>
              階層
            </label>
            <select
              id="floors"
              className={fieldClass}
              value={value.floors}
              onChange={(e) => onChange("floors", e.target.value)}
            >
              <option value="">選択してください</option>
              {FLOORS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="parking" className={labelClass}>
              駐車場
            </label>
            <select
              id="parking"
              className={fieldClass}
              value={value.parking}
              onChange={(e) => onChange("parking", e.target.value)}
            >
              <option value="">選択してください</option>
              {PARKING.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
