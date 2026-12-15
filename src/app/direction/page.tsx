import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/ui";
import { OrderNo, Stamp, Ticket } from "@/components/servio/ticket";

export const metadata: Metadata = { title: "Direction artistique", robots: { index: false } };

/* ------------------------------------------------------------------ */

const PRINCIPLES = [
  ["Le métier d'abord", "Chaque écran parle le langage du restaurant : ticket, rail, service, passe, carte. Pas celui du logiciel."],
  ["Une action orange par écran", "L'orange désigne ce qu'il faut faire maintenant. Partout ailleurs, l'interface reste en bleu nuit et en blanc."],
  ["Les chiffres comme sur un ticket", "Montants, numéros, durées et quantités en chasse fixe : on les lit d'un coup d'œil, ils ne bougent pas quand ils changent."],
  ["Des filets, pas des boîtes", "On sépare par le ton du fond et des filets fins. L'ombre est réservée à ce qui se superpose (ticket, panneau, fenêtre)."],
  ["Le pouce d'abord", "Conçu à 390 px : actions en bas, cibles de 44 px minimum, une main suffit pour l'essentiel."],
] as const;

const COLORS = [
  { name: "Bleu nuit", hex: "#10264F", role: "Structure, texte, navigation. La couleur de la maison.", cls: "bg-navy text-white", share: 14 },
  { name: "Papier", hex: "#F5F7FB", role: "Le fond. Sur lui, les surfaces blanches se posent comme des tickets.", cls: "bg-canvas text-ink border border-line", share: 52 },
  { name: "Blanc", hex: "#FFFFFF", role: "Les surfaces de travail : tickets, listes, formulaires.", cls: "bg-white text-ink border border-line", share: 28 },
  { name: "Orange", hex: "#FF851B", role: "L'action du moment, la nouvelle commande. Jamais décoratif.", cls: "bg-brand text-white", share: 4 },
  { name: "États", hex: "vert · ambre · rouge", role: "Prête, stock bas, retard. Toujours avec un mot, jamais la couleur seule.", cls: "bg-[linear-gradient(90deg,#12a150_33%,#d98a00_33%_66%,#d92d20_66%)] text-white", share: 2 },
];

const MOTION = [
  ["Nouvelle commande", "Le ticket glisse sur le rail depuis la droite", "240 ms"],
  ["Changement de statut", "Le tampon se pose (léger rebond)", "220 ms"],
  ["Ajout au panier", "Le compteur du panier bondit, le plat pulse", "200 ms"],
  ["Pression d'un bouton", "Enfoncement à 97 %", "120 ms"],
  ["Ouverture d'un panneau", "Monte du bas sur mobile, glisse de côté sur ordinateur", "300 ms"],
  ["Chargement", "Silhouette du contenu, jamais de roue qui tourne seule", "—"],
] as const;

const SPACES = [
  { name: "Gérant", nick: "Le carnet", bg: "Papier clair", density: "Aérée", gesture: "Comprendre sa journée en 5 secondes", detail: "Le ticket de caisse du jour remplace les cartes de chiffres. Ce qui demande une action remonte dans « À surveiller »." },
  { name: "Caisse", nick: "Le comptoir", bg: "Blanc, ticket bleu nuit", density: "Dense", gesture: "Encaisser en 3 touches", detail: "Grille de plats à gauche, ticket en cours à droite (en bas sur téléphone). Montants énormes, rendu monnaie immédiat." },
  { name: "Cuisine", nick: "Le passe", bg: "Bleu nuit profond", density: "Très grosse", gesture: "Voir la nouvelle commande de loin", detail: "Les tickets pendent au rail, en grand. Le temps écoulé passe à l'ambre puis au rouge. Un seul gros bouton par ticket." },
  { name: "Stock", nick: "La réserve", bg: "Papier", density: "Liste", gesture: "Savoir quoi racheter", detail: "Organisé par produit. Chaque ligne dit combien de plats on peut encore servir, pas seulement une quantité." },
  { name: "Client", nick: "La carte", bg: "Blanc chaleureux, photos", density: "Généreuse", gesture: "Commander sans compte", detail: "Une carte de restaurant sur téléphone, panier toujours visible en bas. La confirmation est un vrai ticket avec son numéro." },
  { name: "Super-admin", nick: "La régie", bg: "Blanc neutre", density: "Très dense", gesture: "Repérer le restaurant qui a besoin d'aide", detail: "Tableaux compacts, filtres en tête, états d'abonnement lisibles. Sobre et professionnel." },
];

/* ------------------------------------------------------------------ */

export default function DirectionPage() {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="bg-navy text-white">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between px-5 sm:px-8">
          <Logo dark size="sm" />
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-white/55">Direction artistique · v1</span>
        </div>
        <div className="mx-auto max-w-[1080px] px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16">
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-brand">Proposition à valider</p>
          <h1 className="mt-3 max-w-3xl font-display text-[36px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[52px]">
            Le service,<br />pas le logiciel.
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/70">
            SERVIO emprunte son langage visuel à ce que les équipes ont déjà sous les yeux pendant le service :
            le <b className="text-white">ticket</b> de commande, le <b className="text-white">rail</b> où on l&apos;accroche, le <b className="text-white">tampon</b> qui dit où il en est.
            Un restaurateur reconnaît ces formes avant même de lire. C&apos;est notre signature.
          </p>
          <Link href="/direction/gerant" className="mt-8 inline-flex h-12 items-center gap-2 rounded-lg bg-brand px-5 text-[15px] font-semibold text-white transition-colors hover:bg-brand-600">
            Voir l&apos;écran représentatif <ArrowRight size={17} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1080px] px-5 sm:px-8">
        {/* Constat */}
        <Block n="01" title="Ce qu'on évite">
          <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {[
              ["Les 4 cartes de chiffres en haut de chaque tableau de bord", "→ un seul ticket de caisse, lisible comme un vrai ticket."],
              ["Les grilles de tuiles colorées des caisses classiques", "→ des photos de plats sur fond blanc, une seule couleur d'action."],
              ["Les modèles d'administration génériques", "→ chaque espace a sa composition, pensée pour son geste principal."],
              ["Les dégradés, halos et effets de verre", "→ des aplats, des filets, une ombre seulement là où ça se superpose."],
            ].map(([a, b]) => (
              <div key={a} className="border-t border-line pt-4">
                <p className="text-[15px] font-medium text-muted line-through decoration-bad/50">{a}</p>
                <p className="mt-1 text-[15px] text-ink">{b}</p>
              </div>
            ))}
          </div>
        </Block>

        {/* Principes */}
        <Block n="02" title="Cinq principes">
          <ol className="divide-y divide-line border-y border-line">
            {PRINCIPLES.map(([t, d], i) => (
              <li key={t} className="grid gap-1 py-4 sm:grid-cols-[48px_240px_1fr] sm:gap-6">
                <span className="font-mono text-[13px] font-bold text-subtle">{String(i + 1).padStart(2, "0")}</span>
                <p className="font-display text-[16px] font-bold text-navy">{t}</p>
                <p className="text-[15px] leading-relaxed text-ink-2">{d}</p>
              </li>
            ))}
          </ol>
        </Block>

        {/* Couleur */}
        <Block n="03" title="La couleur, avec mesure">
          <div className="flex h-4 overflow-hidden rounded-full">
            {COLORS.map((c) => <div key={c.name} className={c.cls} style={{ width: `${c.share}%` }} title={`${c.name} · ~${c.share} %`} />)}
          </div>
          <p className="mt-2 text-[13px] text-muted">Proportions visées sur un écran type : l&apos;orange ne dépasse jamais quelques pourcents.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {COLORS.map((c) => (
              <div key={c.name}>
                <div className={`flex h-20 items-end rounded-[10px] p-3 font-mono text-[11px] ${c.cls}`}>{c.hex}</div>
                <p className="mt-2 text-[14px] font-semibold text-navy">{c.name}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-muted">{c.role}</p>
              </div>
            ))}
          </div>
        </Block>

        {/* Typographie */}
        <Block n="04" title="Trois voix typographiques">
          <div className="divide-y divide-line border-y border-line">
            <TypeRow name="Manrope · titres" use="Titres d'écran, grands montants">
              <p className="font-display text-[40px] font-bold leading-none tracking-[-0.03em] text-navy">Chez Fatou</p>
            </TypeRow>
            <TypeRow name="Inter · interface" use="Libellés, listes, textes, formulaires">
              <p className="text-[17px] text-ink">Yassa poulet, oignons confits, riz blanc</p>
              <p className="mt-1 text-[14px] text-muted">Retrait · Commande passée il y a 4 min</p>
            </TypeRow>
            <TypeRow name="Chasse fixe · ticket" use="Numéros, montants, durées, quantités">
              <p className="font-mono text-[22px] font-bold tabular text-ink">#042 · 12 min · 5 500 F</p>
            </TypeRow>
          </div>
          <p className="mt-3 text-[13px] text-muted">Pour la chasse fixe, nous proposons JetBrains Mono (libre, très lisible). En attendant votre accord, la police à chasse fixe du système la remplace.</p>
        </Block>

        {/* Signature */}
        <Block n="05" title="La signature : le ticket">
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-4 text-[15px] leading-relaxed text-ink-2">
              <p>Toute commande, partout dans SERVIO, prend la forme d&apos;un <b className="text-navy">ticket</b> : bord inférieur perforé, numéro à chasse fixe, ligne de découpe, tampon de statut.</p>
              <p>Le gérant voit les tickets accrochés au <b className="text-navy">rail</b> du service. La cuisine les voit en grand. Le client reçoit le sien en confirmation de commande.</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Stamp status="nouvelle" /><Stamp status="preparation" /><Stamp status="prete" /><Stamp status="nouvelle" late /><Stamp status="terminee" />
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-x-0 top-0 h-[3px] rounded-full bg-navy/85" />
              <div className="grid grid-cols-2 gap-3 pt-[3px]">
                <SampleTicket n={42} where="Table 4" min="6 min" lines={[["2", "Yassa poulet"], ["1", "Bissap 50cl"]]} total="5 800 F" status="preparation" />
                <SampleTicket n={43} where="Retrait · Awa" min="1 min" lines={[["1", "Thiéboudienne"], ["2", "Pastels"]]} total="3 900 F" status="nouvelle" />
              </div>
            </div>
          </div>
        </Block>

        {/* Formes */}
        <Block n="06" title="Formes et rythme">
          <div className="grid gap-6 sm:grid-cols-3">
            <Spec title="Arrondis" text="6 px pour les contrôles, 10 px pour les surfaces. Les boutons ne sont jamais des pilules.">
              <div className="flex items-end gap-3">
                <span className="h-10 w-20 rounded-[6px] bg-navy" /><span className="h-14 w-20 rounded-[10px] border border-line bg-white" />
              </div>
            </Spec>
            <Spec title="Grille de 4 px" text="Espacements 4 · 8 · 12 · 16 · 24 · 36. Les blocs respirent, sans vide inutile.">
              <div className="flex items-end gap-1.5">{[4, 8, 12, 16, 24, 36].map((s) => <span key={s} className="w-4 rounded-sm bg-brand/80" style={{ height: s }} />)}</div>
            </Spec>
            <Spec title="Icônes" text="Lucide, trait 1,75, 18 px. Seulement à côté d'une action ou dans la navigation.">
              <div className="flex gap-3 text-navy"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M3 12h18M12 3v18" /></svg><span className="text-[13px] text-muted">jamais décoratives</span></div>
            </Spec>
          </div>
        </Block>

        {/* Mouvement */}
        <Block n="07" title="Le mouvement : rapide et utile">
          <table className="w-full text-left text-[14px]">
            <tbody className="divide-y divide-line border-y border-line">
              {MOTION.map(([e, a, d]) => (
                <tr key={e}>
                  <th scope="row" className="py-3 pr-4 font-semibold text-navy">{e}</th>
                  <td className="py-3 pr-4 text-ink-2">{a}</td>
                  <td className="py-3 text-right font-mono text-[13px] text-muted">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Block>

        {/* Espaces */}
        <Block n="08" title="Six espaces, six caractères">
          <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {SPACES.map((s) => (
              <div key={s.name} className="border-t-2 border-navy pt-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{s.name}</p>
                <p className="mt-1 font-display text-[20px] font-bold text-navy">{s.nick}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{s.detail}</p>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                  <dt className="text-muted">Fond</dt><dd className="text-ink">{s.bg}</dd>
                  <dt className="text-muted">Densité</dt><dd className="text-ink">{s.density}</dd>
                  <dt className="text-muted">Geste clé</dt><dd className="font-medium text-ink">{s.gesture}</dd>
                </dl>
              </div>
            ))}
          </div>
        </Block>

        <section className="my-16 flex flex-col gap-5 rounded-[10px] bg-navy p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-9">
          <div>
            <p className="font-display text-[22px] font-bold">Écran représentatif : le service du jour</p>
            <p className="mt-1 text-white/65">Le tableau de bord du gérant, conçu d&apos;abord pour le téléphone, avec les données de démonstration.</p>
          </div>
          <Link href="/direction/gerant" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-600">
            Ouvrir <ArrowRight size={17} />
          </Link>
        </section>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Block({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-line py-12 last:border-0 sm:py-16 lg:grid-cols-[220px_1fr] lg:gap-10">
      <div>
        <p className="font-mono text-[12px] font-bold text-brand-700">{n}</p>
        <h2 className="mt-1 font-display text-[22px] font-bold leading-tight tracking-[-0.02em] text-navy">{title}</h2>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function TypeRow({ name, use, children }: { name: string; use: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 py-5 sm:grid-cols-[200px_1fr] sm:gap-6">
      <div><p className="text-[14px] font-semibold text-navy">{name}</p><p className="text-[13px] text-muted">{use}</p></div>
      <div className="min-w-0 overflow-hidden">{children}</div>
    </div>
  );
}

function Spec({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex h-20 items-end">{children}</div>
      <p className="mt-3 text-[14px] font-semibold text-navy">{title}</p>
      <p className="mt-0.5 text-[13px] leading-snug text-muted">{text}</p>
    </div>
  );
}

function SampleTicket({ n, where, min, lines, total, status }: { n: number; where: string; min: string; lines: [string, string][]; total: string; status: "nouvelle" | "preparation" }) {
  return (
    <Ticket>
      <div className="px-3.5 pb-3 pt-3">
        <div className="flex items-center justify-between"><OrderNo n={n} className="text-[15px]" /><span className="font-mono text-[12px] text-muted">{min}</span></div>
        <p className="mt-0.5 truncate text-[13px] font-medium text-ink-2">{where}</p>
        <div className="cut-line my-2.5" />
        <ul className="space-y-1 text-[13px]">
          {lines.map(([q, l]) => <li key={l} className="flex gap-2"><span className="w-5 font-mono text-[12px] font-bold text-muted">{q}×</span><span className="truncate">{l}</span></li>)}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-2"><Stamp status={status} /><span className="font-mono text-[12.5px] font-bold">{total}</span></div>
      </div>
    </Ticket>
  );
}
