"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronRight, type LucideIcon } from "lucide-react";
import { cn, pct } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions, breadcrumb, className }: {
  title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; breadcrumb?: { label: string; href?: string }[]; className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        {breadcrumb && (
          <nav className="mb-2 flex items-center gap-1 text-xs font-medium text-muted" aria-label="Fil d'Ariane">
            {breadcrumb.map((b, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                {b.href ? <Link href={b.href} className="hover:text-ink">{b.label}</Link> : <span className="text-ink-2">{b.label}</span>}
                {i < breadcrumb.length - 1 && <ChevronRight size={12} />}
              </span>
            ))}
          </nav>
        )}
        <h1 className="font-display text-[26px] font-extrabold leading-tight text-ink sm:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-[15px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Indicateur clé (KPI) — chiffre principal + variation + lien. */
export function StatCard({ label, value, icon: Icon, hint, delta, href, tone = "default", className }: {
  label: string; value: ReactNode; icon?: LucideIcon; hint?: ReactNode; delta?: number; href?: string;
  tone?: "default" | "navy" | "warn" | "bad"; className?: string;
}) {
  const dark = tone === "navy";
  const body = (
    <div className={cn(
      "group relative h-full overflow-hidden rounded-2xl border p-4 transition-all duration-200 sm:p-5",
      dark ? "border-navy-800 bg-navy text-white shadow-[0_12px_32px_-16px_rgb(16_38_79/0.7)]" : "border-line/80 bg-surface shadow-card",
      tone === "warn" && "border-warn/25 bg-gradient-to-br from-warn-50 to-surface",
      tone === "bad" && "border-bad/25 bg-gradient-to-br from-bad-50 to-surface",
      href && "hover:-translate-y-0.5 hover:shadow-pop",
      className,
    )}>
      {dark && <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-brand/25 blur-2xl" />}
      <div className="relative flex items-start justify-between gap-2">
        <p className={cn("text-[13px] font-medium", dark ? "text-white/65" : "text-muted")}>{label}</p>
        {Icon && (
          <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl",
            dark ? "bg-white/10 text-brand" : tone === "warn" ? "bg-warn/10 text-warn" : tone === "bad" ? "bg-bad/10 text-bad" : "bg-navy-50 text-navy")}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <p className="relative mt-1.5 font-display text-[22px] font-extrabold leading-tight tracking-tight tabular sm:text-[26px]">{value}</p>
      <div className="relative mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {delta !== undefined && Number.isFinite(delta) && (
          <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold",
            delta >= 0 ? (dark ? "bg-ok/20 text-[#5be39a]" : "bg-ok-50 text-ok") : (dark ? "bg-bad/25 text-[#ff9aa8]" : "bg-bad-50 text-bad"))}>
            {delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{pct(delta)}
          </span>
        )}
        {hint && <span className={cn(dark ? "text-white/60" : tone === "warn" ? "text-warn" : tone === "bad" ? "text-bad" : "text-muted")}>{hint}</span>}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25">{body}</Link> : body;
}

/** Ligne de réglage : titre + description à gauche, contrôle à droite. */
export function SettingRow({ title, text, children, className }: { title: ReactNode; text?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 border-t border-line py-4 first:border-0 first:pt-0 last:pb-0", className)}>
      <div className="min-w-0"><p className="text-sm font-semibold text-ink">{title}</p>{text && <p className="mt-0.5 text-xs text-muted">{text}</p>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function Section({ title, text, children, className, action }: { title: string; text?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line/80 bg-surface p-5 shadow-card sm:p-6", className)}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div><h2 className="font-display text-base font-bold text-ink">{title}</h2>{text && <p className="mt-0.5 text-sm text-muted">{text}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}
