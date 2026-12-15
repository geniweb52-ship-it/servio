"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { PLAN_CATALOG } from "@/lib/catalog";
import { cn, fcfa } from "@/lib/utils";
import { FAQ } from "./content";

/* ---------- Titres ---------- */

export function SectionHead({ kicker, title, text, center, tone = "light" }: { kicker?: string; title: ReactNode; text?: ReactNode; center?: boolean; tone?: "light" | "dark" }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      {kicker && <p className={cn("text-sm font-semibold", tone === "light" ? "text-brand-700" : "text-brand")}>{kicker}</p>}
      <h2 className={cn("mt-2 font-display text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]", tone === "light" ? "text-navy" : "text-white")}>{title}</h2>
      {text && <p className={cn("mt-3 text-[16px] leading-relaxed", tone === "light" ? "text-muted" : "text-white/65")}>{text}</p>}
    </div>
  );
}

/** En-tête des pages intérieures (fonctionnalités, tarifs…). */
export function PageHero({ kicker, title, text, children }: { kicker: string; title: ReactNode; text: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-line bg-surface">
      <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-sm font-semibold text-brand-700">{kicker}</p>
        <h1 className="mt-2 max-w-3xl font-display text-[32px] font-bold leading-[1.1] tracking-[-0.025em] text-navy sm:text-[42px]">{title}</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted">{text}</p>
        {children}
      </div>
    </section>
  );
}

/* ---------- Tarifs ---------- */

export function PricingCards() {
  const [yearly, setYearly] = useState(false);
  const plans = PLAN_CATALOG.filter((p) => p.active);

  return (
    <div>
      <div className="flex items-center gap-3">
        <div role="radiogroup" aria-label="Période de facturation" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
          {[false, true].map((y) => (
            <button
              key={String(y)} type="button" role="radio" aria-checked={yearly === y} onClick={() => setYearly(y)}
              className={cn("h-9 rounded-md px-4 text-sm font-medium transition-colors", yearly === y ? "bg-navy text-white" : "text-muted hover:text-ink")}
            >
              {y ? "Annuel" : "Mensuel"}
            </button>
          ))}
        </div>
        <span className="text-sm text-muted">Annuel : 2 mois offerts</span>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {plans.map((p) => {
          const hi = p.highlighted;
          const price = yearly ? p.yearlyPrice : p.monthlyPrice;
          return (
            <div key={p.id} className={cn("flex flex-col rounded-xl border bg-surface p-6", hi ? "border-navy ring-1 ring-navy" : "border-line")}>
              <div className="flex items-center justify-between">
                <p className="font-display text-lg font-bold text-navy">{p.name}</p>
                {hi && <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Le plus choisi</span>}
              </div>
              <p className="mt-1 text-sm text-muted">{p.description}</p>
              <p className="mt-5 flex flex-wrap items-baseline gap-x-1.5">
                <span className="font-display text-[30px] font-bold tabular tracking-tight text-ink">{fcfa(price)}</span>
                <span className="text-sm text-muted">/ {yearly ? "an" : "mois"}</span>
              </p>
              <p className="mt-0.5 h-4 text-xs text-muted">{yearly && <>soit {fcfa(Math.round(p.yearlyPrice / 12))} par mois</>}</p>
              <ul className="mt-5 space-y-2.5 border-t border-line pt-5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-ink-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-ok" strokeWidth={2.4} /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-6">
                <Link
                  href={`/inscription?offre=${p.id}`}
                  className={cn(
                    "flex h-11 w-full items-center justify-center rounded-lg text-sm font-semibold transition-colors",
                    hi ? "bg-brand text-white hover:bg-brand-600" : "border border-line text-navy hover:bg-canvas",
                  )}
                >
                  Choisir {p.name}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted">Prix en francs CFA. Abonnement réglé auprès d&apos;All-In-Tech par Wave, Orange Money ou virement.</p>
    </div>
  );
}

/* ---------- FAQ ---------- */

export function FaqList({ limit, filter }: { limit?: number; filter?: string }) {
  const items = FAQ.filter((f) => !filter || f.cat === filter).slice(0, limit);
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.q}>
            <h3>
              <button
                type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-semibold text-navy"
              >
                {f.q}
                <ChevronDown size={18} className={cn("shrink-0 text-muted transition-transform duration-200", isOpen && "rotate-180")} />
              </button>
            </h3>
            <div className={cn("grid transition-[grid-template-rows] duration-200 ease-out", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
              <div className="overflow-hidden">
                <p className="max-w-2xl pb-5 text-[15px] leading-relaxed text-muted">{f.a}</p>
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
    <section className="bg-navy text-white">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-[24px] font-bold tracking-[-0.02em] sm:text-[28px]">Prêt à simplifier votre service ?</h2>
          <p className="mt-2 text-white/65">Créez votre compte et recevez vos premières commandes QR dès ce soir.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/inscription" className="inline-flex h-11 items-center justify-center rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-600">
            Créer mon compte
          </Link>
          <Link href="/contact" className="inline-flex h-11 items-center justify-center rounded-lg border border-white/25 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10">
            Parler à un conseiller
          </Link>
        </div>
      </div>
    </section>
  );
}
