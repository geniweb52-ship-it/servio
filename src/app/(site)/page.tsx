import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowRight, Banknote, CreditCard } from "lucide-react";
import { CtaBand, FaqList, PricingCards, SectionHead } from "@/components/site/blocks";
import { PILLARS, SPACES, STEPS } from "@/components/site/content";
import { HeroMockup } from "@/components/site/hero-mockup";

export const metadata: Metadata = {
  title: { absolute: "SERVIO · La gestion de restaurant simple, pensée pour le Sénégal" },
  description: "Commandes QR et à distance, caisse Wave et Orange Money, écran cuisine et stock en portions : SERVIO réunit tout votre restaurant dans un seul outil.",
};

const STOCK_DEMO = [
  { name: "Riz brisé", qty: "42 portions", fill: 78, tone: "bg-ok" },
  { name: "Poulet", qty: "18 portions", fill: 46, tone: "bg-ok" },
  { name: "Oignons", qty: "1,4 kg", fill: 14, tone: "bg-warn", alert: true },
  { name: "Huile", qty: "0,6 L", fill: 8, tone: "bg-bad", alert: true },
];

const PAYMENTS = [
  { label: "Wave", glyph: <span className="text-[13px] font-black">W</span>, cls: "bg-[#1dc3f2] text-white" },
  { label: "Orange Money", glyph: <span className="text-[11px] font-black">OM</span>, cls: "bg-[#ff7900] text-white" },
  { label: "Espèces", glyph: <Banknote size={17} />, cls: "bg-ok text-white" },
  { label: "Carte", glyph: <CreditCard size={17} />, cls: "bg-navy text-white" },
];

export default function HomePage() {
  return (
    <>
      {/* ---------- Héros ---------- */}
      <section className="bg-surface">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-14">
          <div>
            <h1 className="font-display text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-navy sm:text-[44px] lg:text-[48px]">
              Gérez votre restaurant en toute simplicité avec <span className="text-brand">Servio</span>
            </h1>
            <p className="mt-5 max-w-[470px] text-[17px] leading-relaxed text-ink-2">
              Commandes par QR code et à distance, caisse, écran cuisine et stock en portions. Tout votre service au même endroit, en temps réel.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/inscription" className="inline-flex h-12 items-center justify-center rounded-lg bg-brand px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-600">
                Créer mon compte
              </Link>
              <Link href="/connexion" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-line px-6 text-[15px] font-semibold text-navy transition-colors hover:bg-canvas">
                Essayer la démo <ArrowRight size={16} />
              </Link>
            </div>
            <p className="mt-6 text-sm text-muted">Sans installation · Wave et Orange Money · Pensé pour le téléphone</p>
          </div>
          <HeroMockup />
        </div>
      </section>

      {/* ---------- Piliers ---------- */}
      <section className="border-y border-line bg-canvas">
        <div className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-6 px-5 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-5">
          {PILLARS.map((p) => (
            <div key={p.title} className="flex gap-3 lg:block">
              <p.icon size={22} strokeWidth={1.8} className="mt-0.5 shrink-0 text-brand-700" />
              <div className="lg:mt-3">
                <h3 className="text-[15px] font-semibold text-navy">{p.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Comment ça marche ---------- */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-20">
        <SectionHead kicker="Comment ça marche" title="Opérationnel dès ce soir" text="Pas de matériel spécial ni de formation longue : SERVIO s'ouvre dans le navigateur de vos téléphones et tablettes." />
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
          {STEPS.map((s, i) => (
            <li key={s.n} className="border-t-2 border-navy/10 pt-5 first:border-brand">
              <p className="text-sm font-semibold text-brand-700">Étape {i + 1}</p>
              <h3 className="mt-1 font-display text-lg font-bold text-navy">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Espaces ---------- */}
      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <SectionHead kicker="Un espace pour chacun" title="Toute l'équipe sur le même outil" text="Chaque rôle a son écran, avec seulement ce dont il a besoin." />
            <Link href="/fonctionnalites" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand">
              Toutes les fonctionnalités <ArrowRight size={15} />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SPACES.map((s) => (
              <article key={s.role} className="flex flex-col rounded-xl border border-line p-5">
                <div className="flex items-center gap-2.5 text-navy">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-50"><s.icon size={18} /></span>
                  <span className="text-sm font-semibold">{s.role}</span>
                </div>
                <h3 className="mt-4 font-display text-[17px] font-bold leading-snug text-navy">{s.title}</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-muted">
                  {s.points.map((p) => <li key={p}>{p}</li>)}
                </ul>
                <Link href={s.href} className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-brand-700 hover:text-brand">
                  {s.cta} <ArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Stock & paiements ---------- */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHead kicker="Stock en portions" title="Le stock suit vos ventes" text="Chaque plat vendu déduit ses ingrédients : une portion de riz, 0,2 kg d'oignons, 0,05 L d'huile. Vous êtes prévenu avant la rupture." />
            <div className="mt-8 space-y-4 rounded-xl border border-line bg-surface p-5">
              {STOCK_DEMO.map((s) => (
                <div key={s.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5 font-medium text-ink">{s.name} {s.alert && <AlertTriangle size={14} className="text-warn" />}</span>
                    <span className="tabular text-muted">{s.qty}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-2">
                    <div className={`h-full rounded-full ${s.tone}`} style={{ width: `${s.fill}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <SectionHead kicker="Encaissement" title="Les paiements de vos clients" text="Le client règle à la réception de sa commande. La caisse enregistre le moyen utilisé et calcule la monnaie à rendre." />
            <div className="mt-8 grid grid-cols-2 gap-3">
              {PAYMENTS.map((p) => (
                <div key={p.label} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3.5">
                  <span className={`grid h-9 w-9 place-items-center rounded-lg ${p.cls}`}>{p.glyph}</span>
                  <span className="text-sm font-semibold text-navy">{p.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-[15px] leading-relaxed text-muted">
              Vos clients n&apos;ont pas de compte à créer : leur nom et leur numéro restent simplement sur leur téléphone pour la prochaine commande.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Tarifs ---------- */}
      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-20">
          <SectionHead kicker="Tarifs" title="Une offre pour chaque restaurant" text="Sans engagement ni frais d'installation. Changez d'offre quand vous voulez." />
          <div className="mt-8"><PricingCards /></div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <div>
            <SectionHead kicker="Questions fréquentes" title="Vous vous demandez…" />
            <Link href="/faq" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand">
              Toutes les questions <ArrowRight size={15} />
            </Link>
          </div>
          <FaqList limit={5} />
        </div>
      </section>

      <CtaBand />
    </>
  );
}
