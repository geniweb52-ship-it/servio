import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { CtaBand, PageHero } from "@/components/site/blocks";
import { FEATURE_GROUPS, SPACES } from "@/components/site/content";

export const metadata: Metadata = {
  title: "Fonctionnalités",
  description: "Commandes QR et à distance, caisse, écran cuisine, stock en portions, rapports et gestion d'équipe : découvrez tout ce que fait SERVIO.",
};

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        kicker="Fonctionnalités"
        title={<>Tout votre restaurant, <span className="text-brand">un seul outil</span></>}
        text="De la commande du client jusqu'au rapport du soir, SERVIO relie la salle, la caisse, la cuisine et le stock."
      >
        <nav aria-label="Sections" className="no-scrollbar -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
          {FEATURE_GROUPS.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium text-navy transition-colors hover:bg-canvas">
              <g.icon size={16} /> {g.title}
            </a>
          ))}
        </nav>
      </PageHero>

      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        {FEATURE_GROUPS.map((g) => (
          <section key={g.id} id={g.id} className="grid scroll-mt-20 gap-8 border-b border-line py-12 last:border-0 sm:py-16 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <div>
              <g.icon size={24} strokeWidth={1.8} className="text-brand-700" />
              <h2 className="mt-3 font-display text-[24px] font-bold tracking-[-0.02em] text-navy">{g.title}</h2>
              <p className="mt-2 text-muted">{g.intro}</p>
            </div>
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {g.items.map((it) => (
                <div key={it.title}>
                  <h3 className="flex items-center gap-2 font-semibold text-navy"><it.icon size={17} className="text-muted" /> {it.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{it.text}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="border-t border-line bg-surface py-12 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <h2 className="font-display text-[26px] font-bold tracking-[-0.02em] text-navy sm:text-[32px]">Essayez chaque espace</h2>
          <p className="mt-3 max-w-xl text-muted">La démo contient un restaurant fictif avec des données d&apos;exemple. Rien n&apos;est enregistré sur un serveur.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SPACES.map((s) => (
              <Link key={s.role} href={s.href} className="group flex items-center gap-4 rounded-lg border border-line bg-canvas p-5 transition hover:border-brand/30">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-navy group-hover:bg-brand group-hover:text-white"><s.icon size={20} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted">{s.role}</span>
                  <span className="block truncate text-sm font-bold text-navy">{s.cta}</span>
                </span>
                <ArrowRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
