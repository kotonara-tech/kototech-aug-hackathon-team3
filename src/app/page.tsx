"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdviceOutput } from "@/components/AdviceOutput";
import { DataSourceBadge } from "@/components/DataSourceBadge";
import { DetailPanel } from "@/components/DetailPanel";
import { EngineBadge } from "@/components/EngineBadge";
import { RecommendationBanner } from "@/components/RecommendationBanner";
import { LocationSelector } from "@/components/LocationSelector";
import { OutlineNav } from "@/components/OutlineNav";
import { buildAdviceRequest } from "@/lib/adviceRequest";
import { postAdvice } from "@/lib/apiClient";
import { ADVICE_SECTIONS } from "@/lib/sections";
import type {
  AdviceResult,
  PropertyDetail,
  PropertyDetailField,
} from "@/lib/types";

const EMPTY_DETAIL: PropertyDetail = {
  tsubo: "",
  builtYears: "",
  structure: "",
  propertyType: "",
  floors: "",
  parking: "",
};

/** 表示中のセクションを追跡し、目次の現在地を返す */
function useActiveSection(): string {
  const [activeId, setActiveId] = useState(ADVICE_SECTIONS[0].id);

  useEffect(() => {
    const elements = ADVICE_SECTIONS.map((s) =>
      document.getElementById(s.id),
    ).filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -70% 0px", threshold: 0 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return activeId;
}

export default function Page() {
  const [prefecture, setPrefecture] = useState("");
  const [city, setCity] = useState("");
  const [detail, setDetail] = useState<PropertyDetail>(EMPTY_DETAIL);
  const [result, setResult] = useState<AdviceResult | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeId = useActiveSection();

  const filled = prefecture !== "" && city.trim() !== "";
  const canSubmit = filled && !sending;

  const handlePrefectureChange = (value: string) => {
    setPrefecture(value);
    setCity("");
  };

  const handleDetailChange = (field: PropertyDetailField, value: string) => {
    setDetail((prev) => ({ ...prev, [field]: value }));
  };

  /** 入力内容を JSON にまとめて診断 API へ送る */
  const handleSubmit = async () => {
    setSending(true);
    setError(null);
    try {
      setResult(await postAdvice(buildAdviceRequest(prefecture, city, detail)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "診断に失敗しました。");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-lg text-white">
            家
          </span>
          <div>
            <p className="text-base font-bold">空き家活用アドバイザー</p>
            <p className="text-xs text-slate-500">
              売却・賃貸・保持——あなたの空き家に合った出口を診断します
            </p>
          </div>
          <Link
            href="/help"
            className="ml-auto rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
          >
            判定基準
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <LocationSelector
          prefecture={prefecture}
          city={city}
          onPrefectureChange={handlePrefectureChange}
          onCityChange={setCity}
        />

        <DetailPanel value={detail} onChange={handleDetailChange} />

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="w-full rounded-2xl bg-emerald-600 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none sm:w-auto"
          >
            {sending ? "診断中…" : "この条件で診断する"}
          </button>
          {!filled && (
            <p className="text-sm text-slate-500">
              都道府県を選び市区町村を入力すると診断できます。
            </p>
          )}
          {error && (
            <p
              data-testid="submit-error"
              role="alert"
              className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700"
            >
              {error}
            </p>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="order-last space-y-6 lg:order-none">
            <RecommendationBanner
              recommendation={result?.recommendation ?? null}
              breakdown={result?.breakdown ?? null}
            />
            <EngineBadge engine={result?.engine ?? null} />
            <DataSourceBadge status={result?.dataSource ?? null} />
            <AdviceOutput result={result} />
          </div>

          <aside className="order-first lg:order-none">
            <div className="lg:sticky lg:top-24">
              <OutlineNav activeId={activeId} />
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        診断結果は目安です。実際の売買・賃貸のご判断は専門家にご相談ください。
      </footer>
    </div>
  );
}
