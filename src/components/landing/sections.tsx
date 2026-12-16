/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowRight, Banknote, Check, ChefHat, Mail, MapPin } from "lucide-react";
import { FaqList } from "@/components/site/blocks";
import { COMPANY } from "@/components/site/content";
import { LogoMark } from "@/components/ui";
import { OrderNo, Stamp, Ticket } from "@/components/servio/ticket";
import { TRIAL_DAYS } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { Dashboard, TableCard } from "./hero";
import { Fit } from "./fit";
import { Reveal } from "./reveal";

const img = (id: string, w = 360) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

/* ------------------------------------------------------------------ */
/* Pièces communes                                                     */
/* ------------------------------------------------------------------ */

function Kicker({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "dark" }) {
  return <p className={cn("font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em]", tone === "light" ? "text-brand-700" : "text-brand")}>{children}</p>;
}

function H2({ children, tone = "light", className }: { children: ReactNode; tone?: "light" | "dark"; className?: string }) {
  return <h2 className={cn("mt-3 font-display text-[30px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[40px]", tone === "light" ? "text-navy" : "text-white", className)}>{children}</h2>;
}

type TicketData = { n: number; where: string; min: string; lines: string[]; status: "nouvelle" | "preparation" | "prete"; total?: string; late?: boolean };

function SmallTicket({ t, tone = "paper", big }: { t: TicketData; tone?: "paper" | "night"; big?: boolean }) {
  const night = tone === "night";
  return (
    <Ticket tone={tone}>
      <div className={cn(big ? "px-4 pb-4 pt-3.5" : "px-3.5 pb-3 pt-3")}>
        <div className="flex items-center justify-between">
          <OrderNo n={t.n} className={big ? "text-[20px]" : "text-[14px]"} />
          <span className={cn("font-mono tabular", big ? "text-[14px]" : "text-[11.5px]", t.late ? "font-bold text-bad" : night ? "text-white/55" : "text-muted")}>{t.min}</span>
        </div>
        <p className={cn("truncate", big ? "text-[14px]" : "text-[12px]", night ? "text-white/70" : "text-ink-2")}>{t.where}</p>
        <div className={cn("my-2.5 h-px", night ? "bg-[linear-gradient(90deg,rgb(255_255_255/.18)_50%,transparent_50%)] bg-[length:8px_1px]" : "cut-line")} />
        <ul className={cn("space-y-1", big ? "text-[15px]" : "text-[12px]")}>
          {t.lines.map((l) => {
            const [q, ...rest] = l.split(" ");
            return <li key={l} className="flex gap-2"><span className={cn("w-6 shrink-0 font-mono font-bold", night ? "text-white/45" : "text-muted")}>{q}</span><span className="truncate">{rest.join(" ")}</span></li>;
          })}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Stamp status={t.status} late={t.late} className={night ? (t.status === "preparation" && !t.late ? "border-white/60 bg-white/5 text-white" : "bg-white/5") : undefined} />
          {t.total && <span className="font-mono text-[12px] font-bold">{t.total}</span>}
        </div>
      </div>
    </Ticket>
  );
}

function Bullets({ items, tone = "light" }: { items: string[]; tone?: "light" | "dark" }) {
  return (
    <ul className="mt-6 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
      {items.map((i) => (
        <li key={i} className={cn("flex items-start gap-2.5 text-[15px]", tone === "light" ? "text-ink" : "text-white/85")}>
          <Check size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand" /> {i}
        </li>
      ))}
    </ul>
  );
}

function Chapter({ letter, title, text, bullets, tone = "light" }: { letter: string; title: string; text: string; bullets: string[]; tone?: "light" | "dark" }) {
  return (
    <div>
      <p className={cn("font-mono text-[12px] font-bold", tone === "light" ? "text-muted" : "text-white/45")}>{letter}</p>
      <h3 className={cn("mt-2 font-display text-[24px] font-bold leading-tight tracking-[-0.02em] sm:text-[28px]", tone === "light" ? "text-navy" : "text-white")}>{title}</h3>
      <p className={cn("mt-3 text-[16px] leading-relaxed", tone === "light" ? "text-ink-2" : "text-white/65")}>{text}</p>
      <Bullets items={bullets} tone={tone} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2 · Problème → solution                                             */
/* ------------------------------------------------------------------ */

const PAINS = [
  ["Les commandes se perdent entre la salle et la cuisine.", "Chaque commande devient un ticket, suivi de la table jusqu'au service."],
  ["Le stock se découvre vide au mauvais moment.", "Le stock se met à jour à chaque vente, portion par portion."],
  ["Les pertes et les ruptures arrivent sans prévenir.", "Une alerte avant la rupture, avec le nombre de plats encore possibles."],
  ["On ne sait pas vraiment combien on a vendu.", "La caisse du jour en temps réel, jusque sur votre téléphone."],
  ["Les informations sont éparpillées : cahier, WhatsApp, calculatrice.", "Commandes, stock, menu, équipe et chiffres au même endroit."],
];

export function ProblemSection() {
  return (
    <section className="bg-canvas">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <Reveal>
            <Kicker>Le quotidien</Kicker>
            <H2>Diriger un restaurant ne devrait pas être compliqué.</H2>
            <p className="mt-5 text-[16.5px] leading-relaxed text-ink-2">
              Pendant le coup de feu, il n&apos;y a pas de temps pour chercher une commande ou recompter le stock.
              SERVIO réunit tout ce qui se passe dans votre restaurant sur un seul écran.
            </p>
          </Reveal>
          <ol className="divide-y divide-line border-y border-line">
            {PAINS.map(([pain, fix], i) => (
              <Reveal as="li" key={pain} delay={i * 60} className="grid gap-2 py-5 sm:grid-cols-[1fr_24px_1fr] sm:items-center sm:gap-5">
                <p className="text-[15.5px] leading-snug text-ink-2"><span className="strike-note">{pain}</span></p>
                <ArrowRight size={18} className="hidden text-brand sm:block" />
                <p className="flex gap-2 text-[15.5px] font-semibold leading-snug text-navy">
                  <span className="font-mono text-[12px] font-bold text-brand-700 sm:hidden">→</span>{fix}
                </p>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Fonctionnalités : six chapitres, six compositions              */
/* ------------------------------------------------------------------ */

const CHAPTERS = [
  ["commandes", "Commandes"], ["stock", "Stock"], ["menu", "Menu"], ["tables", "Tables & QR"], ["cuisine", "Cuisine"], ["rapports", "Rapports"],
] as const;

export function FeaturesSection() {
  return (
    <section id="fonctionnalites" className="bg-white">
      <div className="mx-auto max-w-[1200px] px-5 pt-16 sm:px-8 sm:pt-24">
        <Reveal className="max-w-3xl">
          <Kicker>Fonctionnalités</Kicker>
          <H2>Tout ce dont votre restaurant a besoin. Au même endroit.</H2>
        </Reveal>
      </div>

      {/* Sommaire collant */}
      <nav aria-label="Chapitres" className="sticky top-16 z-20 mt-8 border-y border-line bg-white/95 backdrop-blur">
        <div className="no-scrollbar mx-auto flex max-w-[1200px] gap-1 overflow-x-auto px-3 sm:px-6">
          {CHAPTERS.map(([id, label], i) => (
            <a key={id} href={`#${id}`} className="flex h-12 shrink-0 items-center gap-2 px-3 text-[14px] font-medium text-muted transition-colors hover:text-navy">
              <span className="font-mono text-[11px] text-subtle">{String.fromCharCode(65 + i)}</span>{label}
            </a>
          ))}
        </div>
      </nav>

      {/* A · Commandes : le rail pleine largeur */}
      <div id="commandes" className="scroll-mt-28 mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14">
        <Reveal><Chapter letter="A" title="Toutes vos commandes, quel que soit le canal." text="Au comptoir, sur table par QR code ou à distance depuis votre mini-site : elles arrivent au même endroit et avancent en temps réel." bullets={["Commandes sur place", "Commandes par QR code", "Retrait et livraison", "Suivi en temps réel"]} /></Reveal>
        <Reveal delay={100} className="min-w-0">
          <div className="rounded-xl bg-canvas p-4 sm:p-6">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-display font-bold text-navy">En ce moment</span>
              <span className="flex gap-3 text-muted"><span><b className="font-mono text-ink">1</b> nouvelle</span><span><b className="font-mono text-ink">2</b> en cuisine</span></span>
            </div>
            <div className="relative mt-3">
              <div className="absolute inset-x-0 top-0 h-[3px] rounded-full bg-navy/85" />
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pt-[3px] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
                {[
                  { tag: "Sur place", t: { n: 51, where: "Comptoir", min: "2 min", lines: ["2× Chawarma poulet", "1× Coca-Cola 33cl"], status: "preparation", total: "4 700 F" } },
                  { tag: "QR code", t: { n: 52, where: "Table 6", min: "1 min", lines: ["1× Yassa poulet", "2× Jus de bissap"], status: "nouvelle", total: "4 900 F" } },
                  { tag: "À distance", t: { n: 50, where: "Livraison · Ndèye", min: "11 min", lines: ["2× Poulet braisé", "1× Frites"], status: "preparation", total: "8 000 F" } },
                ].map(({ tag, t }) => (
                  <div key={tag} className="w-[210px] shrink-0 sm:w-auto">
                    <SmallTicket t={t as TicketData} />
                    <p className="mt-2 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{tag}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* B · Stock : la réserve et la recette qui se déduit */}
      <div id="stock" className="scroll-mt-28 border-t border-line bg-canvas">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[7fr_5fr] lg:items-center lg:gap-14">
          <Reveal delay={100} className="order-last min-w-0 lg:order-first">
            <div className="grid gap-4 sm:grid-cols-[1.25fr_1fr]">
              <div className="rounded-xl bg-white p-4">
                <p className="font-display text-[15px] font-bold text-navy">Réserve</p>
                <ul className="mt-3 space-y-3.5">
                  {[
                    { n: "Poulet", q: "18 portions", f: 60, tone: "bg-ok", note: "≈ 18 Yassa" },
                    { n: "Riz brisé", q: "42 portions", f: 85, tone: "bg-ok", note: "≈ 42 plats" },
                    { n: "Oignons", q: "1,4 kg", f: 16, tone: "bg-warn", note: "≈ 7 Yassa", alert: true },
                    { n: "Huile", q: "0,6 L", f: 9, tone: "bg-bad", note: "≈ 12 portions", alert: true },
                  ].map((s) => (
                    <li key={s.n}>
                      <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
                        <span className="flex items-center gap-1.5 font-medium text-ink">{s.n}{s.alert && <AlertTriangle size={13} className="text-warn" />}</span>
                        <span className="font-mono text-[12.5px] font-bold text-ink">{s.q}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-line-2"><div className={cn("h-full rounded-full", s.tone)} style={{ width: `${s.f}%` }} /></div>
                      <p className="mt-1 text-[11.5px] text-muted">{s.note} possibles</p>
                    </li>
                  ))}
                </ul>
              </div>
              <Ticket>
                <div className="px-4 pb-4 pt-3">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted">Vente · #052</p>
                  <p className="mt-1 font-display text-[16px] font-bold text-navy">1× Yassa poulet</p>
                  <div className="cut-line my-3" />
                  <p className="text-[12px] text-muted">Déduit automatiquement :</p>
                  <ul className="mt-2 space-y-1.5 font-mono text-[12.5px]">
                    <li className="flex justify-between"><span>Poulet</span><b className="text-bad">− 1 portion</b></li>
                    <li className="flex justify-between"><span>Oignons</span><b className="text-bad">− 0,2 kg</b></li>
                    <li className="flex justify-between"><span>Huile</span><b className="text-bad">− 0,05 L</b></li>
                    <li className="flex justify-between"><span>Riz</span><b className="text-bad">− 1 portion</b></li>
                  </ul>
                </div>
              </Ticket>
            </div>
          </Reveal>
          <Reveal><Chapter letter="B" title="Un stock qui suit vos ventes, portion par portion." text="Indiquez une fois ce que consomme chaque plat. Ensuite, SERVIO déduit tout seul à chaque vente et vous prévient avant la rupture." bullets={["Suivi des quantités", "Portions, kg ou litres", "Alertes de stock", "Déduction selon les recettes"]} /></Reveal>
        </div>
      </div>

      {/* C · Menu : la carte en photos */}
      <div id="menu" className="scroll-mt-28 mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14">
        <Reveal><Chapter letter="C" title="Une carte claire, à jour en un instant." text="Classez vos plats et boissons, ajoutez une photo et une description. Un plat en rupture disparaît de la commande, sans rien imprimer." bullets={["Catégories", "Plats et boissons", "Photos et descriptions", "Prix et disponibilité"]} /></Reveal>
        <Reveal delay={100} className="min-w-0">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ["Poulet braisé & frites", "3 500 F", "photo-1598103442097-8b74394b95c6", true],
              ["Attiéké poisson", "3 500 F", "photo-1519708227418-c8fd9a32b7a2", true],
              ["Riz au poisson", "3 000 F", "photo-1604908176997-125f25cc6f3d", false],
              ["Chawarma poulet", "2 000 F", "photo-1529006557810-274b9b2fc783", true],
              ["Cheeseburger", "3 000 F", "photo-1550547660-d9450f859349", true],
              ["Jus de bissap", "700 F", "photo-1546171753-97d7676e4602", true],
            ].map(([name, price, photo, on]) => (
              <figure key={name as string} className={cn("overflow-hidden rounded-[10px] bg-white ring-1 ring-line", !on && "opacity-60")}>
                <div className="relative aspect-[4/3]">
                  <img src={img(photo as string)} alt={name as string} loading="lazy" className={cn("h-full w-full object-cover", !on && "grayscale")} />
                  {!on && <span className="absolute left-2 top-2 rounded-[4px] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-bad">Rupture</span>}
                </div>
                <figcaption className="flex items-center justify-between gap-2 p-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold text-ink">{name}</span>
                    <span className="font-mono text-[11.5px] font-bold text-navy">{price}</span>
                  </span>
                  <span aria-hidden className={cn("relative h-4 w-7 shrink-0 rounded-full", on ? "bg-ok" : "bg-line")}><span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all", on ? "left-3.5" : "left-0.5")} /></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Reveal>
      </div>

      {/* D · Tables & QR : les chevalets sur la table */}
      <div id="tables" className="scroll-mt-28 border-t border-line bg-canvas">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[7fr_5fr] lg:items-center lg:gap-14">
          <Reveal delay={100} className="order-last lg:order-first">
            <div className="relative flex items-end justify-center gap-3 border-b-[6px] border-navy/10 pb-0 sm:gap-6">
              <TableCard n={1} className="w-[140px] sm:w-[176px]" />
              <TableCard n={2} className="mb-0 w-[140px] -translate-y-3 sm:w-[176px]" />
              <TableCard n={3} className="hidden w-[176px] sm:block" />
            </div>
            <p className="mt-4 text-center text-[13px] text-muted">Un QR code par table, prêt à imprimer. Scannez-en un : la démo de SERVIO s'ouvre sur votre téléphone.</p>
          </Reveal>
          <Reveal><Chapter letter="D" title="Un QR code par table. Aucun compte à créer." text="Le client scanne, consulte la carte et commande depuis son téléphone. La commande arrive en cuisine avec le numéro de sa table." bullets={["Création des tables", "QR code individuel", "Consultation du menu", "Commande sans compte"]} /></Reveal>
        </div>
      </div>

      {/* E · Cuisine : le passe, en sombre */}
      <div id="cuisine" className="scroll-mt-28 bg-[#0b1530] text-white">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-20">
          <Reveal className="grid gap-6 lg:grid-cols-[5fr_7fr] lg:items-end lg:gap-14">
            <div>
              <p className="font-mono text-[12px] font-bold text-white/45">E</p>
              <h3 className="mt-2 font-display text-[24px] font-bold leading-tight tracking-[-0.02em] sm:text-[28px]">La cuisine voit tout, de loin.</h3>
            </div>
            <p className="text-[16px] leading-relaxed text-white/65">Un écran pour tablette, contrasté, avec de gros boutons. Le temps écoulé passe à l&apos;ambre puis au rouge, un signal sonore annonce chaque nouvelle commande.</p>
          </Reveal>
          <Reveal delay={100}>
            <div className="no-scrollbar -mx-5 mt-10 grid auto-cols-[78%] grid-flow-col gap-4 overflow-x-auto px-5 sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-3 sm:px-0">
              {[
                { col: "Nouvelles", dot: "bg-brand", action: "Accepter", btn: "bg-brand", t: { n: 54, where: "Table 2", min: "1 min", lines: ["2× Yassa poulet", "1× Riz au poisson"], status: "nouvelle" } },
                { col: "En préparation", dot: "bg-white", action: "Prête", btn: "bg-ok", t: { n: 49, where: "Livraison · Ibou", min: "17 min", lines: ["1× Attiéké poisson", "2× Chawarma viande"], status: "preparation", late: true } },
                { col: "Prêtes", dot: "bg-ok", action: "Rappeler", btn: "bg-white/10", t: { n: 47, where: "Retrait · Aïda", min: "22 min", lines: ["3× Chawarma poulet", "1× Coca-Cola 33cl"], status: "prete" } },
              ].map((c) => (
                <div key={c.col}>
                  <p className="flex items-center gap-2 text-[13px] font-semibold text-white/70"><span className={cn("h-2 w-2 rounded-full", c.dot)} /> {c.col}</p>
                  <div className="mt-3">
                    <SmallTicket big tone="night" t={c.t as TicketData} />
                    <div className={cn("mt-2 flex h-12 items-center justify-center rounded-md text-[15px] font-bold", c.btn)}>{c.action}</div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <ul className="mt-10 grid gap-x-6 gap-y-2.5 sm:grid-cols-4">
            {["Nouvelles commandes", "Préparation", "Commandes prêtes", "Synchronisation en temps réel"].map((i) => (
              <li key={i} className="flex items-start gap-2.5 text-[15px] text-white/85"><Check size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand" /> {i}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* F · Rapports : un seul graphique utile */}
      <div id="rapports" className="scroll-mt-28 mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14">
        <Reveal><Chapter letter="F" title="Vos chiffres, sans tableur." text="Chaque soir, vous savez ce que vous avez vendu, quand et quoi. Exportez vos ventes quand vous en avez besoin." bullets={["Chiffre d'affaires", "Nombre de commandes", "Panier moyen", "Plats populaires", "Évolution des ventes"]} /></Reveal>
        <Reveal delay={100} className="min-w-0">
          <div className="rounded-xl bg-white p-5 ring-1 ring-line sm:p-6">
            <div className="flex items-baseline justify-between">
              <p className="font-display text-[15px] font-bold text-navy">7 derniers jours</p>
              <p className="font-mono text-[11px] text-muted">FCFA</p>
            </div>
            <dl className="mt-4 grid grid-cols-3 divide-x divide-line">
              {[["Chiffre d'affaires", "1 284 500"], ["Commandes", "362"], ["Panier moyen", "3 548"]].map(([l, v]) => (
                <div key={l} className="px-3 first:pl-0"><dt className="text-[12px] text-muted">{l}</dt><dd className="mt-1 font-mono text-[15px] font-bold text-ink sm:text-[17px]">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-6 flex h-32 items-end gap-2 border-b border-line sm:gap-3">
              {[["Lun", 52], ["Mar", 61], ["Mer", 48], ["Jeu", 66], ["Ven", 88], ["Sam", 100], ["Dim", 74]].map(([d, h], i) => (
                <div key={d as string} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <div className={cn("w-full max-w-[40px] rounded-t-[3px]", i === 6 ? "bg-brand" : "bg-navy/80")} style={{ height: `${h}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex gap-2 font-mono text-[10.5px] text-subtle sm:gap-3">
              {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => <span key={d} className="flex-1 text-center">{d}</span>)}
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-[12px] text-muted">Plats populaires</p>
              <ol className="mt-2 space-y-1.5 text-[13.5px]">
                {[["Poulet braisé & frites", "86"], ["Chawarma poulet", "71"], ["Yassa poulet", "54"]].map(([n, q], i) => (
                  <li key={n} className="flex items-center gap-3"><span className="font-mono text-[11px] font-bold text-subtle">0{i + 1}</span><span className="flex-1 truncate text-ink">{n}</span><span className="font-mono font-bold text-ink">{q}</span></li>
                ))}
              </ol>
            </div>
          </div>
          <p className="mt-2 text-[12px] text-subtle">Illustration avec des données d&apos;exemple.</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5 · Tous les écrans                                                 */
/* ------------------------------------------------------------------ */

export function ScreensSection() {
  return (
    <section className="overflow-hidden border-t border-line bg-canvas">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <Reveal className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-14">
          <div>
            <Kicker>Ordinateur · tablette · téléphone</Kicker>
            <H2>Votre restaurant vous suit partout.</H2>
          </div>
          <p className="text-[16.5px] leading-relaxed text-ink-2">
            Au marché, en famille ou en déplacement : la caisse du jour, les commandes en cours et les alertes de stock sont dans votre poche.
            Aucune installation, il suffit d&apos;un navigateur.
          </p>
        </Reveal>

        <Reveal delay={120} className="relative mx-auto mt-12 flex max-w-[1000px] items-end justify-center">
          {/* Ordinateur */}
          <div aria-hidden className="hidden w-[62%] md:block">
            <div className="rounded-t-[14px] bg-[#0d1424] p-2 pb-0">
              <div className="overflow-hidden rounded-t-[6px]"><Fit width={820} height={446}><Dashboard sent bare /></Fit></div>
            </div>
            <div className="mx-[-4%] h-3 rounded-b-[10px] bg-[#c9d1de]" />
          </div>
          {/* Tablette cuisine */}
          <div aria-hidden className="relative z-10 -ml-[8%] mb-2 hidden w-[30%] md:block">
            <div className="rounded-[16px] bg-[#0d1424] p-2">
              <div className="overflow-hidden rounded-[9px]"><Fit width={560} height={720}><KitchenBoard /></Fit></div>
            </div>
          </div>
          {/* Téléphone du gérant */}
          <div className="relative z-20 w-[250px] md:-ml-[10%] md:w-[24%] md:min-w-[200px]">
            <div className="rounded-[30px] bg-[#0d1424] p-[6px] shadow-[0_30px_60px_-20px_rgba(9,20,45,.5)]">
              <div className="overflow-hidden rounded-[25px] bg-canvas px-3 pb-4 pt-8">
                <p className="text-[10px] text-muted">Mardi · Service du soir</p>
                <p className="font-display text-[15px] font-bold text-navy">Chez Fatou</p>
                <Ticket className="mt-2.5">
                  <div className="px-3 pb-2.5 pt-2">
                    <p className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-muted">Caisse du jour</p>
                    <p className="mt-1 font-display text-[22px] font-bold leading-none tracking-[-0.03em] text-navy">186 500 F</p>
                    <p className="mt-1 text-[9.5px] text-ink-2">encaissés · <b className="text-brand-700">24 000 F</b> à encaisser</p>
                  </div>
                </Ticket>
                <p className="mt-3 text-[11px] font-bold text-navy">À surveiller</p>
                <div className="mt-1.5 divide-y divide-line rounded-[8px] bg-white text-[9.5px]">
                  <p className="flex items-center gap-1.5 px-2 py-1.5"><AlertTriangle size={11} className="text-warn" /><span className="flex-1">Oignons : stock bas</span><b className="font-mono text-warn">1,4 kg</b></p>
                  <p className="flex items-center gap-1.5 px-2 py-1.5"><Banknote size={11} className="text-brand-700" /><span className="flex-1">3 à encaisser</span><b className="font-mono text-brand-700">24 000 F</b></p>
                </div>
                <div className="mt-3 h-[2px] rounded-full bg-navy/80" />
                <div className="mt-[2px] grid grid-cols-2 gap-1.5">
                  {[[48, "Table 3"], [49, "Livraison"]].map(([n, w]) => (
                    <Ticket key={n as number}><div className="px-2 pb-2 pt-1.5"><OrderNo n={n as number} className="text-[10px]" /><p className="truncate text-[9px] text-muted">{w}</p></div></Ticket>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
        <div className="mt-8 flex justify-center gap-6 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
          <span className="hidden md:inline">Ordinateur · gérant</span><span className="hidden md:inline">Tablette · cuisine</span><span>Téléphone · où que vous soyez</span>
        </div>
      </div>
    </section>
  );
}

/** Écran cuisine miniature (tablette). */
function KitchenBoard() {
  const cols: { title: string; dot: string; btn: string; action: string; tickets: TicketData[] }[] = [
    { title: "Nouvelles", dot: "bg-brand", btn: "bg-brand", action: "Accepter", tickets: [{ n: 61, where: "Table 2", min: "1 min", lines: ["2× Yassa poulet"], status: "nouvelle" }, { n: 60, where: "Livraison", min: "3 min", lines: ["1× Mafé bœuf"], status: "nouvelle" }] },
    { title: "En préparation", dot: "bg-white", btn: "bg-ok", action: "Prête", tickets: [{ n: 58, where: "Table 5", min: "9 min", lines: ["1× Thiéboudienne"], status: "preparation" }, { n: 57, where: "Retrait", min: "16 min", lines: ["3× Pastels"], status: "preparation", late: true }] },
    { title: "Prêtes", dot: "bg-ok", btn: "bg-white/10", action: "Servie", tickets: [{ n: 55, where: "Table 3", min: "18 min", lines: ["2× Chawarma"], status: "prete" }] },
  ];
  return (
    <div className="h-[720px] bg-[#0b1530] p-4 text-white">
      <div className="flex items-center justify-between pb-3"><p className="font-display text-[18px] font-bold">Cuisine</p><p className="font-mono text-[15px] text-white/60">20:14</p></div>
      <div className="grid grid-cols-3 gap-3">
        {cols.map((c) => (
          <div key={c.title} className="space-y-3">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-white/70"><span className={cn("h-2 w-2 rounded-full", c.dot)} />{c.title}</p>
            {c.tickets.map((t) => (
              <div key={t.n}>
                <SmallTicket t={t} tone="night" />
                <div className={cn("mt-1.5 flex h-9 items-center justify-center rounded-md text-[13px] font-bold", c.btn)}>{c.action}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 6 · Pourquoi SERVIO                                                 */
/* ------------------------------------------------------------------ */

const WHY = [
  ["Une gestion centralisée", "Commandes, caisse, cuisine, stock, carte et équipe partagent les mêmes informations, au même moment."],
  ["Une utilisation simple", "De gros boutons, des mots du métier, peu d'étapes : votre équipe s'y retrouve dès le premier service."],
  ["Une meilleure maîtrise du stock", "Chaque vente déduit ses ingrédients. Vous savez quoi racheter avant d'être à court."],
  ["Une organisation plus efficace", "La cuisine sait quoi préparer, la caisse sait quoi encaisser, personne ne court après une commande."],
  ["Une visibilité sur vos performances", "Ventes du jour, plats qui marchent, heures de pointe : de quoi décider en connaissance de cause."],
  ["Adaptée aux réalités d'ici", "Francs CFA, Wave et Orange Money, commande sur téléphone, livraison de quartier."],
];

export function WhySection() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <Reveal className="max-w-3xl">
          <Kicker>Pourquoi SERVIO</Kicker>
          <H2>Plus qu&apos;un logiciel. Un véritable allié pour votre restaurant.</H2>
        </Reveal>
        <ol className="mt-12 grid gap-x-14 sm:grid-cols-2">
          {WHY.map(([t, d], i) => (
            <Reveal as="li" key={t} delay={(i % 2) * 80} className="grid grid-cols-[40px_1fr] gap-x-2 border-t border-line py-6">
              <span className="font-mono text-[13px] font-bold text-brand-700">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="font-display text-[18px] font-bold text-navy">{t}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{d}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 7 · Appel à l'action                                                */
/* ------------------------------------------------------------------ */

const RAIL_ITEMS: TicketData[] = [
  { n: 60, where: "Table 1", min: "2 min", lines: ["1× Yassa poulet"], status: "nouvelle" },
  { n: 59, where: "Retrait · Awa", min: "6 min", lines: ["2× Chawarma poulet"], status: "preparation" },
  { n: 58, where: "Table 5", min: "9 min", lines: ["1× Thiéboudienne"], status: "preparation" },
  { n: 57, where: "Livraison · Modou", min: "14 min", lines: ["1× Poulet braisé"], status: "prete" },
  { n: 56, where: "Comptoir", min: "16 min", lines: ["3× Pastels"], status: "prete" },
  { n: 55, where: "Table 3", min: "18 min", lines: ["2× Mafé bœuf"], status: "preparation" },
];

export function CtaSection() {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <div className="mx-auto max-w-[1200px] px-5 pb-10 pt-16 sm:px-8 sm:pt-24">
        <Reveal className="max-w-3xl">
          <h2 className="font-display text-[34px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[52px]">
            Et si vous simplifiiez la gestion de votre restaurant <span className="text-brand">dès aujourd&apos;hui ?</span>
          </h2>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/70">Découvrez une nouvelle façon de gérer vos commandes, votre stock et votre activité.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/inscription" className="group inline-flex h-13 items-center justify-center gap-2 rounded-md bg-brand px-6 text-[16px] font-semibold text-white transition-[background-color,transform] hover:bg-brand-600 active:scale-[0.98]">
              Commencer avec SERVIO <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/contact" className="inline-flex h-13 items-center justify-center rounded-md border border-white/25 px-6 text-[16px] font-semibold text-white transition-colors hover:bg-white/10">
              Nous contacter
            </Link>
          </div>
          <p className="mt-4 text-[13.5px] text-white/55">{TRIAL_DAYS} jours d&apos;essai gratuit · sans moyen de paiement</p>
        </Reveal>
      </div>
      {/* Le rail du service traverse la section */}
      <div aria-hidden className="relative mt-6 overflow-hidden pb-10">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-white/20" />
        <div className="rail-scroll flex w-max gap-4 pt-[3px]">
          {[...RAIL_ITEMS, ...RAIL_ITEMS].map((t, i) => (
            <div key={i} className="w-[200px] shrink-0 opacity-90"><SmallTicket t={t} tone="night" /></div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 8 · FAQ                                                             */
/* ------------------------------------------------------------------ */

export function FaqSection() {
  return (
    <section id="faq" className="bg-white">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <Reveal>
          <Kicker>Questions fréquentes</Kicker>
          <H2>Vos questions, nos réponses.</H2>
          <p className="mt-4 text-[15.5px] text-ink-2">Une autre question ? <Link href="/contact" className="font-semibold text-navy underline decoration-brand decoration-2 underline-offset-4 hover:text-brand-700">Écrivez-nous</Link>.</p>
        </Reveal>
        <FaqList home />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9 · Pied de page                                                    */
/* ------------------------------------------------------------------ */

const FOOTER_COLS = [
  { title: "Plateforme", links: [["Commencer gratuitement", "/inscription"], ["Se connecter", "/connexion"], ["Tarifs", "/tarifs"], ["Mini-site de démonstration", "/r/chez-fatou"]] },
  { title: "Fonctionnalités", links: [["Commandes", "/#commandes"], ["Stock", "/#stock"], ["Menu", "/#menu"], ["Tables & QR", "/#tables"], ["Cuisine", "/#cuisine"], ["Rapports", "/#rapports"]] },
  { title: "Entreprise", links: [["À propos", "/a-propos"], ["Contact", "/contact"]] },
  { title: "Assistance", links: [["Questions fréquentes", "/faq"], ["Nous écrire", `mailto:${COMPANY.email}`]] },
] as const;

export function LandingFooter() {
  return (
    <footer className="bg-navy-950 text-white">
      <div className="mx-auto max-w-[1200px] px-5 pt-14 sm:px-8 sm:pt-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-md bg-white p-1"><LogoMark className="h-full" /></span>
              <span className="leading-none">
                <span className="block font-display text-[19px] font-extrabold">Servio<span className="text-brand">.</span></span>
                <span className="mt-1 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-white/50">Par All-In-Tech</span>
              </span>
            </div>
            <p className="mt-6 max-w-sm font-display text-[22px] font-bold leading-snug tracking-[-0.02em]">
              Simplifiez votre gestion. <span className="text-white/55">Concentrez-vous sur l&apos;essentiel.</span>
            </p>
            <ul className="mt-6 space-y-2 text-[14px] text-white/70">
              <li className="flex items-center gap-2"><Mail size={15} className="text-brand" /><a href={`mailto:${COMPANY.email}`} className="hover:text-white">{COMPANY.email}</a></li>
              <li className="flex items-center gap-2"><MapPin size={15} className="text-brand" />{COMPANY.city}</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {FOOTER_COLS.map((c) => (
              <div key={c.title}>
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/40">{c.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {c.links.map(([l, h]) => <li key={l}><Link href={h} className="text-[14px] text-white/75 transition-colors hover:text-white">{l}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-2 border-t border-white/10 py-6 text-[12.5px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SERVIO · Par All-In-Tech</p>
          <p className="flex items-center gap-1.5"><ChefHat size={14} /> Conçu au Sénégal, pour les restaurants d&apos;ici.</p>
        </div>
      </div>
    </footer>
  );
}
