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
        eyebrow="Fonctionnalités"
        title={<>Tout votre restaurant, <span className="text-brand">un seul outil</span></>}
        text="De la commande du client jusqu'au rapport du soir, SERVIO relie la salle, la caisse, la cuisine et le stock."
      >
        <nav aria-label="Sections" className="no-scrollbar -mx-5 mt-9 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
          {FEATURE_GROUPS.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-navy shadow-soft transition hover:border-brand/40 hover:text-brand-700">
              <g.icon size={16} /> {g.title}
            </a>
          ))}
        </nav>
      </PageHero>

      <div className="mx-auto max-w-[1200px] space-y-6 px-4 pb-20 sm:px-6 sm:pb-28">
        {FEATURE_GROUPS.map((g, gi) => (
          <section key={g.id} id={g.id} className="scroll-mt-28 rounded-[28px] border border-line bg-surface p-6 shadow-card sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
              <div>
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${gi % 2 === 0 ? "bg-brand text-white shadow-brand" : "bg-navy text-white"}`}>
                  <g.icon size={22} />
                </span>
                <h2 className="mt-5 font-display text-[28px] font-extrabold tracking-tight text-navy">{g.title}</h2>
                <p className="mt-2 text-muted">{g.intro}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {g.items.map((it) => (
                  <div key={it.title} className="rounded-2xl border border-line bg-canvas p-5">
                    <it.icon size={20} className="text-brand" />
                    <h3 className="mt-3 font-bold text-navy">{it.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{it.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="bg-surface py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <h2 className="text-center font-display text-[30px] font-extrabold tracking-tight text-navy sm:text-[36px]">Essayez chaque espace</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted">La démo contient un restaurant fictif avec des données d&apos;exemple. Rien n&apos;est enregistré sur un serveur.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SPACES.map((s) => (
              <Link key={s.role} href={s.href} className="group flex items-center gap-4 rounded-2xl border border-line bg-canvas p-5 transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-navy shadow-soft group-hover:bg-brand group-hover:text-white"><s.icon size={20} /></span>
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

      <div className="pt-16 sm:pt-24"><CtaBand /></div>
    </>
  );
}
