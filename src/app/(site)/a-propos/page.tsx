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
        eyebrow="À propos"
        title={<>Moins de papier, <span className="text-brand">plus de service</span></>}
        text="SERVIO est né d'un constat simple : dans beaucoup de restaurants, les commandes se perdent entre la salle et la cuisine, et le stock se découvre vide au mauvais moment."
      />

      <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-20 sm:px-8 sm:pb-28 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-[28px] shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1200&q=80" alt="Cuisine de restaurant en plein service" className="aspect-[4/3] w-full object-cover" loading="lazy" />
          <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-navy/90 p-4 text-white backdrop-blur">
            <p className="text-sm font-bold">Une solution All-In-Tech</p>
            <p className="mt-0.5 text-xs text-white/65">Conçue et maintenue à Dakar</p>
          </div>
        </div>
        <div>
          <h2 className="font-display text-[30px] font-extrabold leading-tight tracking-tight text-navy sm:text-[36px]">Notre mission</h2>
          <div className="mt-5 space-y-4 leading-relaxed text-ink-2">
            <p>Donner à chaque restaurant, du maquis de quartier au restaurant établi, les outils de gestion qu&apos;utilisent les grandes enseignes, à un prix adapté et sans complexité.</p>
            <p>Avec SERVIO, la commande passée par le client arrive directement en cuisine, la caisse sait ce qui reste à encaisser et le stock se met à jour tout seul. Le gérant, lui, suit sa journée depuis son téléphone.</p>
            <p>All-In-Tech développe SERVIO avec les restaurateurs : chaque fonctionnalité répond à un besoin rencontré sur le terrain.</p>
          </div>
        </div>
      </section>

      <section className="bg-surface py-20 sm:py-28">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <h2 className="text-center font-display text-[30px] font-extrabold tracking-tight text-navy sm:text-[36px]">Ce qui nous guide</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <div key={v.title} className="rounded-3xl border border-line bg-canvas p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand text-white shadow-brand"><v.icon size={20} /></span>
                <h3 className="mt-5 font-display text-lg font-extrabold text-navy">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-16 sm:pt-24"><CtaBand /></div>
    </>
  );
}
