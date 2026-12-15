import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { LandingHero } from "@/components/landing/hero";
import { LandingNav } from "@/components/landing/nav";

export const metadata: Metadata = { title: "Proposition · Page d'accueil", robots: { index: false } };

/* Schéma de composition : chaque section, sa mise en page et son comportement mobile. */
const SECTIONS: { n: string; title: string; idea: string; mobile: string; sketch: React.ReactNode }[] = [
  {
    n: "01", title: "Hero · « Votre restaurant mérite mieux… »",
    idea: "Titre éditorial à gauche, promesse et actions à droite. Dessous, la scène produit pose sur une bande bleu nuit : le client commande sur son téléphone, le ticket arrive sur le rail du gérant. Le produit raconte lui-même ce qu'il fait.",
    mobile: "Titre, texte, deux boutons pleine largeur, puis le téléphone seul et le ticket qui arrive en cuisine.",
    sketch: <Sk rows={[["w-7/12 h-6", "w-4/12 h-6"], ["w-full h-14 bg-navy/80"]]} />,
  },
  {
    n: "02", title: "Problème → solution · « Diriger un restaurant ne devrait pas être compliqué »",
    idea: "Deux colonnes face à face. À gauche, le service d'aujourd'hui : cinq difficultés écrites comme des notes griffonnées sur un carnet (barrées une à une au défilement). À droite, la même journée dans SERVIO : un seul écran qui répond à chaque note.",
    mobile: "Les notes s'empilent, chacune suivie de sa réponse SERVIO, sur la même ligne visuelle.",
    sketch: <Sk rows={[["w-5/12 h-16 bg-line", "w-6/12 h-16 bg-white"]]} />,
  },
  {
    n: "03", title: "Fonctionnalités · « Tout ce dont votre restaurant a besoin. Au même endroit. »",
    idea: "Six chapitres, six mises en page différentes, chacun avec un vrai fragment d'interface : le rail des commandes (pleine largeur), la jauge de stock en portions (écran + texte), la carte (grille de photos), le chevalet QR (objet réel), l'écran cuisine (fond sombre), les rapports (un seul graphique utile).",
    mobile: "Un onglet de chapitres collant en haut, chaque chapitre tient en un écran.",
    sketch: <Sk rows={[["w-full h-6 bg-navy/80"], ["w-5/12 h-8", "w-6/12 h-8 bg-white"], ["w-3/12 h-8", "w-3/12 h-8", "w-5/12 h-8 bg-[#0d1424]"]]} />,
  },
  {
    n: "04", title: "Comment ça marche · 4 étapes",
    idea: "Une ligne horizontale numérotée 01 → 04, comme les étapes d'un ticket. Un seul aperçu à droite change selon l'étape survolée ou affichée.",
    mobile: "Les étapes deviennent une ligne verticale, l'aperçu suit sous chaque étape.",
    sketch: <Sk rows={[["w-2/12 h-5", "w-2/12 h-5", "w-2/12 h-5", "w-2/12 h-5", "w-3/12 h-12 bg-white"]]} />,
  },
  {
    n: "05", title: "Tous les écrans · « Votre restaurant vous suit partout »",
    idea: "Ordinateur, tablette (écran cuisine) et téléphone du gérant côte à côte, à l'échelle réelle les uns des autres. Une phrase : vous êtes au marché, la caisse du jour est dans votre poche.",
    mobile: "Le téléphone devant, les deux autres écrans en défilement horizontal.",
    sketch: <Sk rows={[["w-6/12 h-12 bg-white", "w-3/12 h-10 bg-[#0d1424]", "w-1/12 h-9 bg-white"]]} />,
  },
  {
    n: "06", title: "Pourquoi SERVIO · « Plus qu'un logiciel. Un véritable allié »",
    idea: "Une liste éditoriale à deux colonnes, sans cartes : un titre court et une phrase par bénéfice. Aucun chiffre, témoignage ni logo de partenaire inventé.",
    mobile: "Une seule colonne, des filets fins entre les bénéfices.",
    sketch: <Sk rows={[["w-5/12 h-3", "w-5/12 h-3"], ["w-5/12 h-3", "w-5/12 h-3"], ["w-5/12 h-3", "w-5/12 h-3"]]} />,
  },
  {
    n: "07", title: "Appel à l'action · « Et si vous simplifiiez… dès aujourd'hui ? »",
    idea: "Grand aplat bleu nuit, titre très grand, un bouton orange. Le rail de tickets traverse la section en bas, en mouvement lent : la page se termine sur le service.",
    mobile: "Bouton pleine largeur, rail réduit à deux tickets.",
    sketch: <Sk rows={[["w-full h-14 bg-navy/90"]]} />,
  },
  {
    n: "08", title: "FAQ · 8 questions",
    idea: "Titre à gauche, accordéons à droite, séparés par des filets. Les réponses s'en tiennent à ce que le produit fait vraiment.",
    mobile: "Une colonne, zones de toucher de 56 px.",
    sketch: <Sk rows={[["w-3/12 h-6", "w-8/12 h-3"], ["w-3/12 h-0", "w-8/12 h-3"]]} />,
  },
  {
    n: "09", title: "Pied de page · SERVIO — Par All-In-Tech",
    idea: "Quatre colonnes (Plateforme, Fonctionnalités, Entreprise, Assistance), contact, mentions légales et confidentialité, signature « Simplifiez votre gestion. Concentrez-vous sur l'essentiel. »",
    mobile: "Colonnes en accordéon, contact en premier.",
    sketch: <Sk rows={[["w-3/12 h-8 bg-navy-950", "w-2/12 h-8 bg-navy-950", "w-2/12 h-8 bg-navy-950", "w-2/12 h-8 bg-navy-950"]]} />,
  },
];

export default function HomeProposal() {
  return (
    <div className="min-h-dvh bg-white">
      <div className="flex items-center justify-between gap-3 bg-ink px-4 py-2 text-[12px] text-white/70">
        <Link href="/direction" className="inline-flex items-center gap-1.5 font-medium text-white hover:text-brand"><ArrowLeft size={14} /> Direction artistique</Link>
        <span className="truncate">Proposition · page d&apos;accueil · aperçu du hero</span>
      </div>

      <LandingNav />
      <LandingHero />

      <section className="bg-canvas">
        <div className="mx-auto max-w-[1080px] px-5 py-14 sm:px-8 sm:py-20">
          <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-brand-700">Composition proposée</p>
          <h2 className="mt-3 max-w-2xl font-display text-[28px] font-bold leading-tight tracking-[-0.025em] text-navy sm:text-[34px]">
            Une page qui raconte un service, du premier scan au compte de la caisse.
          </h2>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">
            Pas de succession de cartes identiques : chaque section a sa propre composition et montre un vrai morceau du produit.
            Le fil rouge reste le ticket SERVIO, du hero jusqu&apos;à l&apos;appel à l&apos;action.
          </p>

          <ol className="mt-10 divide-y divide-line border-y border-line">
            {SECTIONS.map((s) => (
              <li key={s.n} className="grid gap-4 py-6 md:grid-cols-[44px_1fr_200px] md:gap-6">
                <span className="font-mono text-[13px] font-bold text-brand-700">{s.n}</span>
                <div>
                  <h3 className="font-display text-[17px] font-bold text-navy">{s.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{s.idea}</p>
                  <p className="mt-2 text-[13.5px] text-muted"><b className="font-semibold text-navy">Mobile :</b> {s.mobile}</p>
                </div>
                <div className="order-first md:order-none">{s.sketch}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}

/** Mini schéma filaire d'une section. */
function Sk({ rows }: { rows: string[][] }) {
  return (
    <div aria-hidden className="space-y-1.5 rounded-[8px] border border-line bg-canvas p-2.5">
      {rows.map((r, i) => (
        <div key={i} className="flex items-end gap-1.5">
          {r.map((c, j) => <span key={j} className={`block rounded-[3px] ${c.includes("bg-") ? "" : "bg-line"} ${c}`} />)}
        </div>
      ))}
    </div>
  );
}
