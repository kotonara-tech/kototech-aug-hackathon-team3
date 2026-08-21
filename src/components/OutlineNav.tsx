"use client";

import { ADVICE_SECTIONS } from "@/lib/sections";

type Props = {
  activeId: string;
};

export function OutlineNav({ activeId }: Props) {
  const handleClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="目次"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <p className="mb-3 text-xs font-bold tracking-widest text-slate-400">
        目次
      </p>
      <ol className="space-y-1">
        {ADVICE_SECTIONS.map((section, index) => {
          const active = section.id === activeId;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={active ? true : undefined}
                onClick={(e) => handleClick(e, section.id)}
                className={`flex items-baseline gap-2 rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? "bg-emerald-50 font-bold text-emerald-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="text-xs tabular-nums opacity-60"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                {section.title}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
