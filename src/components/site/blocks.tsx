"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Sparkles } from "lucide-react";
import { PLAN_CATALOG } from "@/lib/catalog";
import { cn, fcfa } from "@/lib/utils";
import { FAQ } from "./content";

/* ---------- Titres ---------- */

export function Eyebrow({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "dark" }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider",
      tone === "light" ? "bg-brand-50 text-brand-700" : "bg-white/10 text-brand",
    )}>
      {children}
    </span>
  );
}

export function SectionHead({ eyebrow, title, text, center, tone = "light" }: { eyebrow?: string; title: ReactNode; text?: ReactNode; center?: boolean; tone?: "light" | "dark" }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
      <h2 className={cn("mt-4 font-display text-[30px] font-extrabold leading-[1.1] tracking-tight sm:text-[40px]", tone === "light" ? "text-navy" : "text-white")}>{title}</h2>
      {text && <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", tone === "light" ? "text-muted" : "text-white/65")}>{text}</p>}
    </div>
  );
}

/** En-tête des pages intérieures (fonctionnalités, tarifs…). */
export function PageHero({ eyebrow, title, text, children }: { eyebrow: string; title: ReactNode; text: ReactNode; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-canvas pb-14 pt-28 sm:pb-20 sm:pt-36">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl" />
      <div className="relative mx-auto max-w-[1200px] px-5 text-center sm:px-8">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mx-auto mt-5 max-w-3xl font-display text-[36px] font-extrabold leading-[1.05] tracking-tight text-navy sm:text-[52px]">{title}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{text}</p>
        {children}
      </div>
    </section>
  );
}

/* ---------- Tarifs ---------- */

export function PricingCards({ compact }: { compact?: boolean }) {
  const [yearly, setYearly] = useState(false);
  const plans = PLAN_CATALOG.filter((p) => p.active);

  return (
    <div>
      <div className="flex justify-center">
        <div role="radiogroup" aria-label="Période de facturation" className="inline-flex rounded-2xl border border-line bg-surface p-1 shadow-soft">
          {[false, true].map((y) => (
            <button
              key={String(y)} type="button" role="radio" aria-checked={yearly === y} onClick={() => setYearly(y)}
              className={cn("inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition", yearly === y ? "bg-navy text-white shadow-soft" : "text-muted hover:text-ink")}
            >
              {y ? "Annuel" : "Mensuel"}
              {y && <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-bold", yearly ? "bg-brand text-white" : "bg-brand-50 text-brand-700")}>2 mois offerts</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-3 lg:items-stretch">
        {plans.map((p) => {
          const hi = p.highlighted;
          const price = yearly ? p.yearlyPrice : p.monthlyPrice;
          return (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-3xl border p-6 sm:p-7",
                hi ? "border-navy bg-navy text-white shadow-[0_30px_60px_-30px_rgba(16,38,79,.65)] lg:-my-3 lg:py-10" : "border-line bg-surface shadow-card",
              )}
            >
              {hi && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shadow-brand">
                  <Sparkles size={12} /> Le plus choisi
                </span>
              )}
              <p className={cn("font-display text-xl font-extrabold", hi ? "text-white" : "text-navy")}>{p.name}</p>
              <p className={cn("mt-1 text-sm", hi ? "text-white/65" : "text-muted")}>{p.description}</p>
              <p className="mt-6 flex flex-wrap items-baseline gap-x-1.5">
                <span className={cn("font-display text-[34px] font-extrabold tabular tracking-tight", hi ? "text-white" : "text-ink")}>{fcfa(price)}</span>
                <span className={cn("text-sm", hi ? "text-white/60" : "text-muted")}>/ {yearly ? "an" : "mois"}</span>
              </p>
              {yearly && <p className={cn("mt-1 text-xs", hi ? "text-white/55" : "text-muted")}>soit {fcfa(Math.round(p.yearlyPrice / 12))} par mois</p>}
              {!compact && (
                <ul className="mt-6 space-y-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full", hi ? "bg-brand text-white" : "bg-ok-50 text-ok")}><Check size={12} strokeWidth={3} /></span>
                      <span className={hi ? "text-white/85" : "text-ink-2"}>{f}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-auto pt-7">
                <Link
                  href={`/inscription?offre=${p.id}`}
                  className={cn(
                    "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition",
                    hi ? "bg-brand text-white shadow-brand hover:bg-brand-600" : "border border-line bg-canvas text-navy hover:border-navy/25 hover:bg-navy-50",
                  )}
                >
                  Choisir {p.name} <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-6 text-center text-xs text-muted">Prix en francs CFA. Abonnement réglé auprès d&apos;All-In-Tech par Wave, Orange Money ou virement.</p>
    </div>
  );
}

/* ---------- FAQ ---------- */

export function FaqList({ limit, filter }: { limit?: number; filter?: string }) {
  const items = FAQ.filter((f) => !filter || f.cat === filter).slice(0, limit);
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.q}>
            <h3>
              <button
                type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-[15px] font-bold text-navy transition hover:bg-canvas sm:px-7"
              >
                {f.q}
                <ChevronDown size={18} className={cn("shrink-0 text-muted transition-transform duration-200", isOpen && "rotate-180 text-brand")} />
              </button>
            </h3>
            <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
              <div className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-muted sm:px-7">{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Bandeau d'appel ---------- */

export function CtaBand() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 sm:pb-24">
      <div className="relative overflow-hidden rounded-[28px] bg-navy px-6 py-10 text-white sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-64 w-64 rounded-full bg-navy-600/40 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-tight sm:text-[36px]">
              Prêt à simplifier votre service ?
            </h2>
            <p className="mt-3 max-w-xl text-white/70">
              Créez votre compte, ajoutez votre menu et recevez vos premières commandes QR dès ce soir.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/inscription" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-600">
              Créer mon compte <ArrowRight size={17} />
            </Link>
            <Link href="/contact" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/20 px-6 text-sm font-bold text-white transition hover:bg-white/10">
              Parler à un conseiller
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
