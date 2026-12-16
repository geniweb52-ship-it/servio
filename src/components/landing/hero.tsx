"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Banknote, Bell, CalendarCheck, Check, Coins, Minus, Plus, QrCode, ShoppingBag, Smartphone } from "lucide-react";
import { OrderNo, Stamp, Ticket } from "@/components/servio/ticket";
import { TRIAL_DAYS } from "@/lib/catalog";
import { useOrigin, useQR } from "@/lib/qr";
import { cn } from "@/lib/utils";

const img = (id: string, w = 240) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export function LandingHero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-b from-white via-white to-canvas">
      <div className="mx-auto max-w-[1200px] px-5 pt-6 sm:px-8 sm:pt-10 lg:pt-12">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <p className="animate-in inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1.5 pr-3 text-[12.5px] font-medium text-ink-2 shadow-[0_1px_2px_rgba(9,20,45,.05)]">
              <span className="rounded-full bg-brand/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-brand-700">Inclus</span>
              Commande QR sur table, sans application
            </p>
            <h1 className="animate-in mt-4 font-display text-[34px] font-bold leading-[1.05] tracking-[-0.035em] text-navy [animation-delay:60ms] sm:text-[46px] lg:text-[54px]">
              Commandes, stock, caisse&nbsp;: tout votre restaurant <span className="text-brand">au même endroit.</span>
            </h1>
          </div>
          <div className="animate-in [animation-delay:120ms] lg:col-span-5 lg:pb-1">
            <p className="text-[16px] leading-relaxed text-ink-2 sm:text-[16.5px]">
              Vos clients commandent depuis leur table, la cuisine reçoit le ticket, le stock se met à jour tout seul. Vous suivez votre caisse en temps réel, même depuis votre téléphone.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
              <Link href="/inscription" className="group inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-brand px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(255,133,27,.7)] transition-[background-color,transform] hover:bg-brand-600 active:scale-[0.98]">
                Essayer gratuitement · {TRIAL_DAYS} jours <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link href="/demo" className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-line bg-white px-5 text-[15px] font-semibold text-navy transition-colors hover:border-navy/30 hover:bg-canvas">
                <QrCode size={16} /> Voir la démo, sans compte
              </Link>
            </div>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-2">
              <li className="flex items-center gap-1.5"><CalendarCheck size={14} className="text-ok" />Sans moyen de paiement</li>
              <li className="flex items-center gap-1.5"><Smartphone size={14} className="text-ok" />Wave &amp; Orange Money</li>
              <li className="flex items-center gap-1.5"><Coins size={14} className="text-ok" />Prix en FCFA</li>
            </ul>
          </div>
        </div>
      </div>
      <Stage />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* La scène : téléphone du client → rail du gérant                     */
/* ------------------------------------------------------------------ */

type Step = 0 | 1 | 2 | 3;

function useLoop(): Step {
  const [step, setStep] = useState<Step>(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setStep(2); return; }
    const durations = [2600, 700, 3200, 600];
    let s: Step = 0;
    let t: ReturnType<typeof setTimeout>;
    const next = () => { s = ((s + 1) % 4) as Step; setStep(s); t = setTimeout(next, durations[s]); };
    t = setTimeout(next, durations[0]);
    return () => clearTimeout(t);
  }, []);
  return step;
}

function Stage() {
  const step = useLoop();
  const sent = step >= 2;
  return (
    <div className="relative mt-8 sm:mt-10">
      {/* Le passe : bande bleu nuit pleine largeur sur laquelle repose la scène */}
      <div className="absolute inset-x-0 bottom-0 top-[38%] bg-navy" />
      <div className="relative mx-auto max-w-[1200px] px-5 pb-10 sm:px-8 sm:pb-14">
        <div className="relative flex items-end justify-center gap-6 lg:justify-between">
          <Dashboard sent={sent} />
          <div className="relative shrink-0 lg:-ml-24 lg:mb-[-12px] lg:mr-[176px]">
            <Phone step={step} />
            <TableCard className="absolute -right-[196px] bottom-2 hidden lg:block" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Le téléphone du client (menu QR) ---------- */

const MENU = [
  { name: "Poulet braisé & frites", price: "3 500 F", img: img("photo-1598103442097-8b74394b95c6"), qty: 1 },
  { name: "Attiéké poisson", price: "3 500 F", img: img("photo-1519708227418-c8fd9a32b7a2"), qty: 0 },
  { name: "Jus de bissap", price: "700 F", img: img("photo-1546171753-97d7676e4602"), qty: 2 },
];

function Phone({ step }: { step: Step }) {
  const sent = step >= 2;
  return (
    <div aria-hidden className="relative w-[244px] rounded-[34px] bg-[#0d1424] p-[7px] shadow-[0_30px_60px_-20px_rgba(9,20,45,.55)] sm:w-[260px]">
      <div className="relative h-[480px] overflow-hidden rounded-[28px] bg-canvas sm:h-[500px]">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-[#0d1424]" />
        {/* En-tête du restaurant */}
        <div className="bg-white px-4 pb-3 pt-10">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">Table 4 · Sur place</p>
          <p className="font-display text-[17px] font-bold text-navy">Chez Fatou</p>
          <div className="mt-2 flex gap-1.5 text-[10.5px]">
            {["Plats", "Grillades", "Boissons"].map((c, i) => (
              <span key={c} className={cn("rounded-[5px] px-2 py-1 font-medium", i === 0 ? "bg-navy text-white" : "bg-canvas text-muted")}>{c}</span>
            ))}
          </div>
        </div>

        {/* Carte */}
        <div className={cn("space-y-2 px-3 pt-3 transition-opacity duration-300", sent && "opacity-0")}>
          {MENU.map((d) => (
            <div key={d.name} className="flex items-center gap-2.5 rounded-[10px] bg-white p-2">
              <img src={d.img} alt="" className="h-12 w-12 shrink-0 rounded-[8px] object-cover" loading="lazy" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[11.5px] font-semibold leading-tight text-ink">{d.name}</p>
                <p className="mt-0.5 whitespace-nowrap font-mono text-[10.5px] font-bold text-navy">{d.price}</p>
              </div>
              {d.qty > 0 ? (
                <span className="flex shrink-0 items-center gap-1 rounded-[6px] bg-canvas p-0.5">
                  <span className="grid h-5 w-5 place-items-center rounded-[4px] bg-white text-navy"><Minus size={12} /></span>
                  <span className="w-3 text-center font-mono text-[11px] font-bold">{d.qty}</span>
                  <span className="grid h-5 w-5 place-items-center rounded-[4px] bg-navy text-white"><Plus size={12} /></span>
                </span>
              ) : (
                <span className="grid h-7 w-7 place-items-center rounded-[6px] border border-line text-navy"><Plus size={13} /></span>
              )}
            </div>
          ))}
        </div>

        {/* Confirmation : le ticket du client */}
        <div className={cn("absolute inset-x-3 top-[112px] transition-all duration-300", sent ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0")}>
          <div className="text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-ok text-white"><Check size={22} strokeWidth={3} /></span>
            <p className="mt-2 font-display text-[15px] font-bold text-navy">Commande envoyée</p>
            <p className="text-[11px] text-muted">La cuisine l&apos;a reçue</p>
          </div>
          <Ticket className="mt-3">
            <div className="px-3 pb-3 pt-2.5">
              <div className="flex items-center justify-between"><OrderNo n={43} className="text-[14px]" /><Stamp status="nouvelle" /></div>
              <div className="cut-line my-2" />
              <p className="flex justify-between text-[11.5px]"><span><b className="font-mono">1×</b> Poulet braisé & frites</span></p>
              <p className="mt-1 flex justify-between text-[11.5px]"><span><b className="font-mono">2×</b> Jus de bissap</span></p>
              <p className="mt-2 flex justify-between border-t border-line pt-2 text-[11.5px] font-semibold"><span>À payer à la table</span><span className="font-mono">4 900 F</span></p>
            </div>
          </Ticket>
        </div>

        {/* Barre panier */}
        <div className={cn("absolute inset-x-3 bottom-4 transition-all duration-300", sent && "translate-y-24 opacity-0")}>
          <div className={cn(
            "flex h-12 items-center justify-between rounded-[10px] px-3.5 text-white transition-[transform,background-color] duration-150",
            step === 1 ? "scale-[0.97] bg-brand-700" : "bg-brand",
          )}>
            <span className="flex items-center gap-2 whitespace-nowrap text-[12.5px] font-semibold"><ShoppingBag size={15} /> {step === 1 ? "Envoi…" : "Commander · 3"}</span>
            <span className="whitespace-nowrap font-mono text-[12.5px] font-bold">4 900 F</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Le chevalet QR posé sur la table ---------- */

/**
 * Chevalet de table avec un VRAI QR code : scanné avec un téléphone, il ouvre la démo de l'application
 * de gestion (/demo). Sur ordinateur, un clic l'ouvre aussi.
 */
export function TableCard({ className, n = 4 }: { className?: string; n?: number }) {
  const origin = useOrigin();
  const url = origin ? `${origin}/demo` : "";
  const qr = useQR(url, 480, "L");
  return (
    <Link href="/demo" className={cn("group block w-[176px]", className)} title="Scannez avec votre téléphone, ou cliquez, pour essayer SERVIO">
      <div className="rounded-[10px] bg-white p-2.5 text-center shadow-[0_20px_40px_-18px_rgba(9,20,45,.6)] transition-transform group-hover:-translate-y-1">
        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">Table</p>
        <p className="font-display text-[26px] font-bold leading-none text-navy">{n}</p>
        {/* Le QR code prend toute la largeur du chevalet : lisible par un téléphone, même à l'écran. */}
        <div className="mt-2 grid aspect-square w-full place-items-center rounded-[4px] bg-white ring-1 ring-line">
          {qr
            ? <img src={qr} alt="QR code : essayer la démo de SERVIO" className="h-full w-full [image-rendering:pixelated]" />
            : <span className="h-[80%] w-[80%] animate-pulse rounded-[2px] bg-line-2" />}
        </div>
        <p className="mt-2 text-[10.5px] font-semibold leading-tight text-navy">Scannez pour essayer la démo</p>
      </div>
      <div className="mx-auto h-2 w-[86%] rounded-b-[6px] bg-white/80" />
    </Link>
  );
}

/* ---------- Le tableau de bord du gérant ---------- */

const BARS = [8, 14, 30, 46, 38, 22, 18, 26, 44, 62, 70, 52];
const RAIL = [
  { n: 40, where: "Table 2", min: "14 min", lines: ["1× Riz au poisson", "1× Eau 50cl"], status: "preparation" as const, total: "3 500 F" },
  { n: 41, where: "Retrait · Awa", min: "9 min", lines: ["2× Chawarma poulet"], status: "prete" as const, total: "4 000 F" },
  { n: 42, where: "Livraison · Moussa", min: "4 min", lines: ["1× Attiéké poisson", "1× Coca-Cola 33cl"], status: "preparation" as const, total: "5 200 F" },
];

export function Dashboard({ sent, bare }: { sent: boolean; bare?: boolean }) {
  return (
    <div aria-hidden className={cn("w-full overflow-hidden bg-canvas", bare ? "" : "hidden max-w-[820px] rounded-[12px] shadow-[0_40px_80px_-30px_rgba(9,20,45,.55)] ring-1 ring-black/5 md:block")}>
      {/* Barre de l'application */}
      <div className="flex h-10 items-center justify-between bg-white px-4">
        <span className="font-mono text-[10.5px] text-muted">servio.sn/service</span>
        <span className="relative text-navy">
          <Bell size={15} />
          <span className={cn("absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 font-mono text-[9px] font-bold text-white transition-transform", sent && "animate-bump")}>{sent ? 4 : 3}</span>
        </span>
      </div>
      <div className="grid grid-cols-[150px_1fr]">
        {/* Navigation */}
        <div className="bg-navy px-2.5 py-3 text-[11px] text-white/60">
          <p className="px-2 pb-3 font-display text-[13px] font-bold text-white">Servio<span className="text-brand">.</span></p>
          {["Service", "Commandes", "Stock", "Carte & recettes", "Tables & QR", "Rapports"].map((n, i) => (
            <p key={n} className={cn("relative rounded-[5px] px-2 py-1.5", i === 0 && "bg-white/10 font-semibold text-white")}>
              {i === 0 && <span className="absolute -left-2.5 top-1.5 h-4 w-[3px] rounded-r bg-brand" />}{n}
            </p>
          ))}
        </div>
        <div className="p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10.5px] text-muted">Mardi · Service du soir</p>
              <p className="font-display text-[17px] font-bold text-navy">Chez Fatou</p>
            </div>
            <span className="rounded-[4px] bg-ok-50 px-1.5 py-0.5 text-[10px] font-semibold text-ok">● Ouvert</span>
          </div>
          <div className="mt-3 grid grid-cols-[1.15fr_1fr] gap-3">
            <Ticket>
              <div className="px-3.5 pb-3 pt-2.5">
                <div className="flex justify-between font-mono text-[8.5px] uppercase tracking-[0.08em] text-muted"><span>Caisse du jour</span><span>20:14</span></div>
                <p className="mt-1.5 font-display text-[26px] font-bold leading-none tracking-[-0.03em] text-navy tabular">186 500 F</p>
                <p className="mt-1 text-[10px] text-ink-2">encaissés · <span className="font-semibold text-brand-700">{sent ? "28 900 F" : "24 000 F"}</span> à encaisser</p>
                <div className="mt-2.5 flex h-9 items-end gap-[2px]">
                  {BARS.map((h, i) => <span key={i} className={cn("flex-1 rounded-t-[1px]", i === BARS.length - 1 ? "bg-brand" : "bg-navy/75")} style={{ height: `${h}%` }} />)}
                  {[0, 1, 2].map((i) => <span key={`f${i}`} className="h-full flex-1 border-b border-dashed border-line" />)}
                </div>
              </div>
            </Ticket>
            <div>
              <p className="text-[11px] font-bold text-navy">À surveiller</p>
              <div className="mt-1.5 divide-y divide-line rounded-[8px] bg-white text-[10px]">
                <p className="flex items-center gap-2 px-2.5 py-2"><AlertTriangle size={12} className="shrink-0 text-warn" /><span className="min-w-0 flex-1"><b className="block font-semibold text-ink">Oignons : stock bas</b><span className="text-muted">Encore 6 Yassa possibles</span></span><span className="font-mono font-bold text-warn">1,4 kg</span></p>
                <p className="flex items-center gap-2 px-2.5 py-2"><Banknote size={12} className="shrink-0 text-brand-700" /><span className="min-w-0 flex-1"><b className="block font-semibold text-ink">{sent ? 4 : 3} commandes à encaisser</b><span className="text-muted">Caisse</span></span><span className="font-mono font-bold text-brand-700">{sent ? "28 900 F" : "24 000 F"}</span></p>
              </div>
            </div>
          </div>
          {/* Le rail */}
          <p className="mt-4 text-[11px] font-bold text-navy">En ce moment <span className="font-mono text-muted">{sent ? 4 : 3}</span></p>
          <div className="relative mt-2">
            <div className="absolute inset-x-0 top-0 h-[2px] rounded-full bg-navy/80" />
            <div className="flex gap-2 overflow-hidden pt-[2px]">
              {sent && <div key="new" className="w-[150px] shrink-0 animate-rail-in"><MiniTicket visible n={43} where="Table 4" lines={["1× Poulet braisé & frites", "2× Jus de bissap"]} status="nouvelle" total="4 900 F" min="0 min" /></div>}
              {RAIL.map((t) => (
                <div key={t.n} className="w-[150px] shrink-0 transition-transform duration-300">
                  <MiniTicket visible {...t} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniTicket({
  visible, n = 43, where = "Table 4", min = "0 min", lines = ["1× Poulet braisé & frites", "2× Jus de bissap"], status = "nouvelle", total = "4 900 F",
}: { visible: boolean; n?: number; where?: string; min?: string; lines?: string[]; status?: "nouvelle" | "preparation" | "prete"; total?: string }) {
  return (
    <div className={cn("transition-all duration-300", visible ? "opacity-100" : "translate-y-2 opacity-0")}>
      <Ticket>
        <div className="px-2.5 pb-2.5 pt-2">
          <div className="flex items-center justify-between"><OrderNo n={n} className="text-[11.5px]" /><span className="font-mono text-[9.5px] text-muted">{min}</span></div>
          <p className="truncate text-[10px] text-ink-2">{where}</p>
          <div className="cut-line my-1.5" />
          {lines.map((l) => <p key={l} className="truncate text-[10px] text-ink">{l}</p>)}
          <div className="mt-2 flex items-center justify-between"><Stamp status={status} className="h-5 px-1 text-[8.5px]" /><span className="font-mono text-[10px] font-bold">{total}</span></div>
        </div>
      </Ticket>
    </div>
  );
}
