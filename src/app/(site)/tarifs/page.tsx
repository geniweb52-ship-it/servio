import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { CtaBand, FaqList, PageHero, PricingCards } from "@/components/site/blocks";
import { PLAN_CATALOG } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Tarifs",
  description: "Les offres SERVIO Essentiel, Pro et Business, en francs CFA, sans engagement ni frais d'installation.",
};

const limit = (v: number | null) => (v === null ? "Illimité" : String(v));

const ROWS: { label: string; values: (string | boolean)[] }[] = [
  { label: "Utilisateurs", values: PLAN_CATALOG.map((p) => limit(p.limits.users)) },
  { label: "Tables avec QR code", values: PLAN_CATALOG.map((p) => limit(p.limits.tables)) },
  { label: "Plats au menu", values: PLAN_CATALOG.map((p) => limit(p.limits.dishes)) },
  { label: "Commandes & caisse", values: [true, true, true] },
  { label: "Stock en portions", values: [true, true, true] },
  { label: "Menu QR sur table", values: [true, true, true] },
  { label: "Mini-site de commande à distance", values: [false, true, true] },
  { label: "Écran cuisine temps réel", values: [false, true, true] },
  { label: "Rapports & statistiques", values: [false, true, true] },
  { label: "Export comptable", values: [false, false, true] },
  { label: "Accompagnement dédié", values: [false, false, true] },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Tarifs"
        title={<>Des prix clairs, <span className="text-brand">en francs CFA</span></>}
        text="Sans engagement, sans frais d'installation. Changez d'offre à tout moment depuis votre espace."
      />

      <section className="mx-auto -mt-4 max-w-[1200px] px-4 pb-20 sm:px-6"><PricingCards /></section>

      <section className="mx-auto max-w-[1000px] px-4 pb-20 sm:px-6 sm:pb-28">
        <h2 className="text-center font-display text-[28px] font-extrabold tracking-tight text-navy sm:text-[34px]">Comparer les offres</h2>
        <div className="thin-scrollbar mt-8 overflow-x-auto rounded-3xl border border-line bg-surface shadow-card">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas">
                <th scope="col" className="px-5 py-4 text-left font-semibold text-muted">Inclus</th>
                {PLAN_CATALOG.map((p) => (
                  <th key={p.id} scope="col" className={`px-4 py-4 text-center font-display text-base font-extrabold ${p.highlighted ? "text-brand-700" : "text-navy"}`}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.label} className="border-b border-line last:border-0">
                  <th scope="row" className="px-5 py-3.5 text-left font-medium text-ink-2">{r.label}</th>
                  {r.values.map((v, i) => (
                    <td key={i} className={`px-4 py-3.5 text-center ${PLAN_CATALOG[i].highlighted ? "bg-brand-50/50" : ""}`}>
                      {typeof v === "string" ? <span className="font-bold text-ink tabular">{v}</span>
                        : v ? <Check size={18} className="mx-auto text-ok" strokeWidth={2.6} aria-label="Inclus" />
                        : <Minus size={18} className="mx-auto text-subtle" aria-label="Non inclus" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-[820px] px-4 pb-20 sm:px-6 sm:pb-28">
        <h2 className="mb-8 text-center font-display text-[28px] font-extrabold tracking-tight text-navy sm:text-[34px]">Questions sur l&apos;abonnement</h2>
        <FaqList filter="Abonnement" />
        <div className="mt-4"><FaqList filter="Paiement" /></div>
      </section>

      <CtaBand />
    </>
  );
}
