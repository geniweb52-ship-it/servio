import type { Metadata } from "next";
import { HeartHandshake, MapPin, Smartphone, Sparkles } from "lucide-react";
import { CtaBand, PageHero } from "@/components/site/blocks";

export const metadata: Metadata = {
  title: "À propos",
  description: "SERVIO est conçu par All-In-Tech à Dakar pour aider les restaurants, maquis et fast-foods du Sénégal à mieux gérer leur service.",
};

const VALUES = [
  { icon: MapPin, title: "Conçu ici", text: "Francs CFA, Wave, Orange Money, plats locaux, livraison de quartier : SERVIO part de la réalité des restaurants sénégalais." },
  { icon: Smartphone, title: "Mobile d'abord", text: "Tout fonctionne sur un simple téléphone. Pas de caisse coûteuse, pas d'installation compliquée." },
  { icon: Sparkles, title: "Simple avant tout", text: "Un serveur, un caissier ou un cuisinier doit pouvoir s'en servir dès le premier service." },
  { icon: HeartHandshake, title: "Accompagnement humain", text: "Une équipe joignable qui vous aide à démarrer et à tirer le meilleur de l'outil." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        kicker="À propos"
        title={<>Moins de papier, <span className="text-brand">plus de service</span></>}
        text="SERVIO est né d'un constat simple : dans beaucoup de restaurants, les commandes se perdent entre la salle et la cuisine, et le stock se découvre vide au mauvais moment."
      />

      <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1200&q=80" alt="Cuisine de restaurant en plein service" className="aspect-[4/3] w-full object-cover" loading="lazy" />
        </div>
        <div>
          <h2 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em] text-navy sm:text-[32px]">Notre mission</h2>
          <div className="mt-5 space-y-4 leading-relaxed text-ink-2">
            <p>Donner à chaque restaurant, du maquis de quartier au restaurant établi, les outils de gestion qu&apos;utilisent les grandes enseignes, à un prix adapté et sans complexité.</p>
            <p>Avec SERVIO, la commande passée par le client arrive directement en cuisine, la caisse sait ce qui reste à encaisser et le stock se met à jour tout seul. Le gérant, lui, suit sa journée depuis son téléphone.</p>
            <p>All-In-Tech développe SERVIO avec les restaurateurs : chaque fonctionnalité répond à un besoin rencontré sur le terrain.</p>
          </div>
        </div>
      </section>

      <section className="bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <h2 className="font-display text-[26px] font-bold tracking-[-0.02em] text-navy sm:text-[32px]">Ce qui nous guide</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <div key={v.title} className="rounded-xl border border-line bg-canvas p-6">
                <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand text-white"><v.icon size={20} /></span>
                <h3 className="mt-5 font-display text-lg font-bold text-navy">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
