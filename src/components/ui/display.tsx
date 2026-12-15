"use client";

import type { ReactNode } from "react";
import { cn, initials } from "@/lib/utils";

/* ---------- Card ---------- */
export function Card({ className, children, as: As = "div", ...rest }: { className?: string; children: ReactNode; as?: "div" | "section" | "article" } & React.HTMLAttributes<HTMLDivElement>) {
  return <As className={cn("rounded-2xl border border-line/80 bg-surface shadow-card", className)} {...rest}>{children}</As>;
}

export function CardHeader({ title, subtitle, action, className, icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 px-5 pt-5", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy">{icon}</span>}
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-bold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ---------- Badge ---------- */
export type Tone = "neutral" | "brand" | "ok" | "warn" | "bad" | "info" | "navy";

export function Badge({ tone = "neutral", children, className, dot, size = "md" }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold",
        size === "md" ? "px-2.5 py-0.5 text-xs" : "px-2 py-px text-[11px]",
        tone === "neutral" && "bg-line-2 text-ink-2",
        tone === "brand" && "bg-brand-50 text-brand-700",
        tone === "ok" && "bg-ok-50 text-ok",
        tone === "warn" && "bg-warn-50 text-warn",
        tone === "bad" && "bg-bad-50 text-bad",
        tone === "info" && "bg-info-50 text-info",
        tone === "navy" && "bg-navy text-white",
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/* ---------- Switch ---------- */
export function Switch({ checked, onChange, label, disabled, size = "md" }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean; size?: "sm" | "md" }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-40",
        size === "md" ? "h-6 w-11" : "h-5 w-9",
        checked ? "bg-ok" : "bg-navy/15",
      )}
    >
      <span className={cn(
        "inline-block rounded-full bg-white shadow-[0_1px_3px_rgb(16_38_79/0.25)] transition-transform duration-200",
        size === "md" ? "h-5 w-5" : "h-4 w-4",
        checked ? (size === "md" ? "translate-x-[22px]" : "translate-x-[18px]") : "translate-x-0.5",
      )} />
    </button>
  );
}

/* ---------- Avatar ---------- */
const avatarTints = ["bg-navy text-white", "bg-brand text-white", "bg-[#17a398] text-white", "bg-[#2f5fb3] text-white", "bg-[#7a4fd1] text-white", "bg-[#c95f05] text-white"];
export function Avatar({ name, size = "md", className }: { name: string; size?: "xs" | "sm" | "md" | "lg"; className?: string }) {
  const i = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % avatarTints.length;
  return (
    <span className={cn(
      "inline-grid shrink-0 place-items-center rounded-full font-semibold",
      size === "xs" && "h-6 w-6 text-[10px]", size === "sm" && "h-8 w-8 text-xs", size === "md" && "h-10 w-10 text-sm", size === "lg" && "h-14 w-14 text-lg",
      avatarTints[i], className,
    )} aria-hidden>
      {initials(name)}
    </span>
  );
}

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-lg", className)} aria-hidden />;
}

export function PageSkeleton({ kpis = 4 }: { kpis?: number }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Chargement">
      <div className="space-y-2"><Skeleton className="h-8 w-60" /><Skeleton className="h-4 w-80 max-w-full" /></div>
      {kpis > 0 && <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">{Array.from({ length: kpis }, (_, i) => <Skeleton key={i} className="h-[118px] rounded-2xl" />)}</div>}
      <div className="grid gap-4 xl:grid-cols-3"><Skeleton className="h-80 rounded-2xl xl:col-span-2" /><Skeleton className="h-80 rounded-2xl" /></div>
    </div>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({ icon, title, text, action, className, compact }: { icon: ReactNode; title: string; text?: string; action?: ReactNode; className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 text-center", compact ? "py-8" : "py-14", className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-navy-50" />
        <div className="absolute inset-0 -m-6 rounded-full bg-navy-50/50" />
        <div className="relative grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface text-navy shadow-card">{icon}</div>
      </div>
      <p className="mt-2 font-display text-base font-bold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------- Divers ---------- */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">{children}</kbd>;
}

export function ProgressBar({ value, tone = "brand", className }: { value: number; tone?: "brand" | "ok" | "warn" | "bad" | "navy"; className?: string }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-line-2", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500",
          tone === "brand" && "bg-brand", tone === "ok" && "bg-ok", tone === "warn" && "bg-warn", tone === "bad" && "bg-bad", tone === "navy" && "bg-navy")}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function LiveDot({ tone = "ok", label }: { tone?: "ok" | "brand" | "muted" | "bad"; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-semibold">
      <span className="relative flex h-2 w-2">
        {tone !== "muted" && <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", tone === "ok" && "bg-ok", tone === "brand" && "bg-brand", tone === "bad" && "bg-bad")} />}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", tone === "ok" && "bg-ok", tone === "brand" && "bg-brand", tone === "bad" && "bg-bad", tone === "muted" && "bg-subtle")} />
      </span>
      {label}
    </span>
  );
}
