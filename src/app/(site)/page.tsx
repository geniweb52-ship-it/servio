import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowRight, Banknote, Check, CreditCard, Play, QrCode, Smartphone, Wifi } from "lucide-react";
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
      <section className="relative overflow-hidden pt-24 sm:pt-32 lg:pt-36">
        <div
          className="absolute inset-0 bg-cover bg-[center_55%] opacity-90 max-lg:opacity-25"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1800&q=80')" }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-canvas)_0%,var(--color-canvas)_44%,color-mix(in_oklab,var(--color-canvas)_70%,transparent)_60%,color-mix(in_oklab,var(--color-canvas)_10%,transparent)_100%)] max-lg:bg-canvas/80" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent" />

        <div className="relative mx-auto grid max-w-[1200px] items-center gap-6 px-5 sm:px-8 lg:grid-cols-[46%_54%]">
          <div className="animate-in py-4 text-center lg:py-10 lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-white/90 py-1 pl-1 pr-3 text-xs font-bold text-navy shadow-soft">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-white"><QrCode size={13} /></span>
              La solution tout-en-un pour vos restaurants
            </span>
            <h1 className="mx-auto mt-6 max-w-[580px] font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.035em] text-navy sm:text-[56px] lg:mx-0 lg:text-[62px]">
              Gérez votre restaurant en toute simplicité avec <span className="text-brand">Servio.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[520px] text-base leading-relaxed text-ink-2 sm:text-lg lg:mx-0">
              Commandes par QR code et à distance, caisse, écran cuisine et stock en portions : tout votre service, synchronisé en temps réel.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link href="/inscription" className="inline-flex h-13 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-[15px] font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-600">
                Créer mon compte <ArrowRight size={17} />
              </Link>
              <Link href="/connexion" className="inline-flex h-13 items-center justify-center gap-2 rounded-xl border border-line bg-white px-6 text-[15px] font-bold text-navy shadow-soft transition hover:-translate-y-0.5 hover:border-navy/20">
                <Play size={15} fill="currentColor" /> Essayer la démo
              </Link>
            </div>
            <ul className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2.5 text-[13px] font-semibold text-navy lg:justify-start">
              {["Sans installation", "Wave & Orange Money", "Pensé pour le mobile"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-ok-50 text-ok"><Check size={12} strokeWidth={3} /></span> {t}
                </li>
              ))}
            </ul>
          </div>
          <HeroMockup />
        </div>
      </section>

      {/* ---------- Piliers ---------- */}
      <section className="relative z-10 mx-auto -mt-2 max-w-[1200px] px-4 sm:px-6">
        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-line bg-surface shadow-card sm:grid-cols-2 lg:grid-cols-5">
          {PILLARS.map((p, i) => (
            <div key={p.title} className={`group flex gap-4 border-line p-5 lg:flex-col lg:gap-0 lg:p-6 ${i < PILLARS.length - 1 ? "border-b lg:border-b-0 lg:border-r" : ""} ${i % 2 === 0 ? "sm:border-r" : ""} ${i === 3 ? "sm:border-b-0" : ""}`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-navy-50 text-navy transition group-hover:bg-brand group-hover:text-white">
                <p.icon size={21} strokeWidth={1.9} />
              </span>
              <div className="lg:mt-4">
                <h3 className="text-[15px] font-bold text-navy">{p.title}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Comment ça marche ---------- */}
      <section className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 sm:py-28">
        <SectionHead center eyebrow="Comment ça marche" title="Opérationnel dès ce soir" text="Pas de matériel spécial ni de formation longue : SERVIO s'installe dans le navigateur de vos téléphones et tablettes." />
        <ol className="mt-14 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.n} className="relative rounded-3xl border border-line bg-surface p-7 shadow-soft">
              <span className="font-display text-[44px] font-extrabold leading-none text-brand/20">{s.n}</span>
              <h3 className="mt-3 font-display text-lg font-extrabold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              {i < STEPS.length - 1 && <ArrowRight className="absolute -right-4 top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-line bg-white p-1.5 text-brand md:block" size={30} />}
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Espaces ---------- */}
      <section className="bg-surface py-20 sm:py-28">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHead eyebrow="Un espace pour chacun" title="Toute l'équipe sur le même outil" text="Chaque rôle a son écran, avec seulement ce dont il a besoin." />
            <Link href="/fonctionnalites" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand">
              Toutes les fonctionnalités <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SPACES.map((s, i) => (
              <article key={s.role} className={`group flex flex-col rounded-3xl border p-6 transition hover:-translate-y-1 ${i === 0 ? "border-navy bg-navy text-white shadow-[0_30px_60px_-30px_rgba(16,38,79,.6)]" : "border-line bg-canvas hover:shadow-card"}`}>
                <div className="flex items-center gap-3">
                  <span className={`grid h-11 w-11 place-items-center rounded-2xl ${i === 0 ? "bg-brand text-white" : "bg-white text-navy shadow-soft"}`}><s.icon size={20} /></span>
                  <span className={`text-xs font-bold uppercase tracking-wider ${i === 0 ? "text-white/55" : "text-muted"}`}>{s.role}</span>
                </div>
                <h3 className={`mt-5 font-display text-lg font-extrabold leading-snug ${i === 0 ? "text-white" : "text-navy"}`}>{s.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {s.points.map((p) => (
                    <li key={p} className={`flex items-start gap-2 text-sm ${i === 0 ? "text-white/80" : "text-ink-2"}`}>
                      <Check size={15} className="mt-0.5 shrink-0 text-brand" strokeWidth={2.6} /> {p}
                    </li>
                  ))}
                </ul>
                <Link href={s.href} className={`mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-bold ${i === 0 ? "text-brand" : "text-navy group-hover:text-brand-700"}`}>
                  {s.cta} <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Stock & paiements ---------- */}
      <section className="mx-auto grid max-w-[1200px] gap-5 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-[28px] bg-navy p-7 text-white sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-brand/20 blur-3xl" />
          <SectionHead tone="dark" eyebrow="Stock en portions" title="Le stock suit vos ventes" text="Chaque plat vendu déduit ses ingrédients. Vous êtes alerté avant la rupture." />
          <div className="relative mt-8 space-y-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
            {STOCK_DEMO.map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-semibold">{s.name} {s.alert && <AlertTriangle size={14} className="text-brand" />}</span>
                  <span className="tabular text-white/70">{s.qty}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full ${s.tone}`} style={{ width: `${s.fill}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col rounded-[28px] border border-line bg-surface p-7 shadow-card sm:p-10">
          <SectionHead eyebrow="Encaissement" title="Les paiements de vos clients" text="Le client règle à la réception. La caisse enregistre le moyen utilisé et calcule la monnaie à rendre." />
          <div className="mt-8 grid grid-cols-2 gap-3">
            {PAYMENTS.map((p) => (
              <div key={p.label} className="flex items-center gap-3 rounded-2xl border border-line bg-canvas p-3.5">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${p.cls}`}>{p.glyph}</span>
                <span className="text-sm font-bold text-navy">{p.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-auto grid gap-3 pt-8 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4">
              <Smartphone size={18} className="mt-0.5 shrink-0 text-brand-700" />
              <p className="text-[13px] leading-relaxed text-ink-2"><b className="text-navy">Sans compte client.</b> Nom et téléphone restent sur l&apos;appareil du client.</p>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-navy-50 p-4">
              <Wifi size={18} className="mt-0.5 shrink-0 text-navy" />
              <p className="text-[13px] leading-relaxed text-ink-2"><b className="text-navy">Temps réel.</b> Cuisine, caisse et gérant voient la même commande.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Tarifs ---------- */}
      <section className="border-y border-line bg-surface py-20 sm:py-28">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <SectionHead center eyebrow="Tarifs" title="Une offre pour chaque restaurant" text="Sans engagement, sans frais d'installation. Changez d'offre quand vous voulez." />
          <div className="mt-12"><PricingCards /></div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mx-auto grid max-w-[1200px] gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHead eyebrow="Questions fréquentes" title="Vous vous demandez…" text="Les réponses aux questions que posent le plus souvent les restaurateurs." />
          <Link href="/faq" className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand">
            Toutes les questions <ArrowRight size={16} />
          </Link>
        </div>
        <FaqList limit={5} />
      </section>

      <CtaBand />
    </>
  );
}
