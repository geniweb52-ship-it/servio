"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Contrôle segmenté (2 à 4 choix). */
export function Segmented<T extends string | number>({ value, onChange, options, className, size = "md", full }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[]; className?: string; size?: "sm" | "md"; full?: boolean;
}) {
  return (
    <div className={cn("inline-flex rounded-xl border border-line bg-line-2/70 p-1", full && "flex w-full", className)} role="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)} role="tab" aria-selected={active} onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-all",
              size === "md" ? "h-9 px-3.5 text-sm" : "h-7 px-2.5 text-xs",
              full && "min-w-0 flex-1 gap-1 px-1.5 text-[13px] sm:text-sm",
              active ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink",
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cn("min-w-5 rounded-full px-1.5 text-[11px] leading-5 tabular", active ? "bg-brand text-white" : "bg-line text-ink-2")}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Onglets soulignés pour la navigation interne d'une page. */
export function Tabs<T extends string>({ value, onChange, tabs, className }: {
  value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number; icon?: ReactNode }[]; className?: string;
}) {
  return (
    <div className={cn("no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0", className)} role="tablist">
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value} role="tab" aria-selected={active} onClick={() => onChange(t.value)}
            className={cn(
              "relative inline-flex h-11 shrink-0 items-center gap-2 px-3 text-sm font-semibold transition-colors",
              active ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {t.icon}{t.label}
            {t.count !== undefined && <span className={cn("rounded-full px-1.5 text-[11px] leading-5 tabular", active ? "bg-brand-50 text-brand-700" : "bg-line-2 text-ink-2")}>{t.count}</span>}
            {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
          </button>
        );
      })}
    </div>
  );
}

/** Puces filtrantes défilantes (catégories, canaux…). */
export function ChipGroup<T extends string>({ value, onChange, options, className }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[]; className?: string;
}) {
  return (
    <div className={cn("no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value} onClick={() => onChange(o.value)} aria-pressed={active}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition",
              active ? "border-navy bg-navy text-white shadow-soft" : "border-line bg-surface text-ink-2 hover:border-navy/25 hover:text-ink",
            )}
          >
            {o.label}
            {o.count !== undefined && <span className={cn("tabular", active ? "text-white/60" : "text-subtle")}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
