import Link from "next/link";
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { CtaBand, FaqList, PageHero } from "@/components/site/blocks";

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description: "Installation, commandes QR, stock en portions, paiements et abonnement : les réponses aux questions des restaurateurs sur SERVIO.",
};

const CATEGORIES = ["Démarrage", "Commandes", "Paiement", "Abonnement"] as const;

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Questions fréquentes" text="Tout ce qu'il faut savoir avant de se lancer avec SERVIO." />
      <div className="mx-auto max-w-[820px] space-y-12 px-4 pb-20 sm:px-6 sm:pb-24">
        {CATEGORIES.map((c) => (
          <section key={c}>
            <h2 className="mb-4 font-display text-xl font-extrabold text-navy">{c}</h2>
            <FaqList filter={c} />
          </section>
        ))}
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface p-8 text-center shadow-soft">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700"><MessageCircle size={22} /></span>
          <div>
            <p className="font-display text-lg font-extrabold text-navy">Vous ne trouvez pas votre réponse ?</p>
            <p className="mt-1 text-sm text-muted">L&apos;équipe All-In-Tech vous répond rapidement.</p>
          </div>
          <Link href="/contact" className="inline-flex h-11 items-center rounded-xl bg-navy px-5 text-sm font-bold text-white hover:bg-navy-800">Nous contacter</Link>
        </div>
      </div>
      <CtaBand />
    </>
  );
}
