"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BookOpen, Boxes, Check, QrCode } from "lucide-react";
import { OrderNo, Stamp, Ticket } from "@/components/servio/ticket";
import { TRIAL_DAYS } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

const STEPS: { title: string; text: string; preview: ReactNode }[] = [
  {
    title: "Créez votre espace restaurant",
    text: `Le nom, la ville, votre compte gérant : deux minutes suffisent. L'essai gratuit de ${TRIAL_DAYS} jours démarre aussitôt.`,
    preview: (
      <div className="space-y-3">
        {[["Nom du restaurant", "Chez Fatou"], ["Ville", "Dakar"], ["Téléphone", "77 123 45 67"]].map(([l, v]) => (
          <div key={l}><p className="text-[12px] font-semibold text-ink-2">{l}</p><div className="mt-1 flex h-10 items-center rounded-md border border-line bg-white px-3 text-[14px] text-ink">{v}</div></div>
        ))}
        <div className="flex h-11 items-center justify-center rounded-md bg-brand text-[14px] font-semibold text-white">Commencer l&apos;essai · {TRIAL_DAYS} jours</div>
      </div>
    ),
  },
  {
    title: "Configurez votre menu, vos tables et votre stock",
    text: "Ajoutez vos plats avec leurs photos, créez vos tables et imprimez leurs QR codes, saisissez votre stock.",
    preview: (
      <ul className="divide-y divide-line rounded-[10px] bg-white">
        {[
          [BookOpen, "Carte", "24 plats · 5 catégories"],
          [QrCode, "Tables", "8 QR codes prêts à imprimer"],
          [Boxes, "Stock", "18 produits · seuils d'alerte"],
        ].map(([Icon, t, d]) => {
          const I = Icon as typeof BookOpen;
          return (
            <li key={t as string} className="flex items-center gap-3 px-4 py-3.5">
              <I size={18} className="text-navy" />
              <span className="flex-1"><b className="block text-[14px] font-semibold text-ink">{t as string}</b><span className="text-[12.5px] text-muted">{d as string}</span></span>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-ok text-white"><Check size={13} strokeWidth={3} /></span>
            </li>
          );
        })}
      </ul>
    ),
  },
  {
    title: "Recevez et gérez vos commandes",
    text: "Les commandes arrivent sur le rail, la cuisine les accepte, la caisse les encaisse. Tout avance en temps réel.",
    preview: (
      <div className="mx-auto max-w-[260px]">
        <div className="h-[3px] rounded-full bg-navy/85" />
        <Ticket className="animate-rail-in">
          <div className="px-4 pb-4 pt-3">
            <div className="flex items-center justify-between"><OrderNo n={1} className="text-[17px]" /><span className="font-mono text-[12px] text-muted">à l&apos;instant</span></div>
            <p className="text-[13px] text-ink-2">Table 4 · QR code</p>
            <div className="cut-line my-2.5" />
            <p className="text-[13px]"><b className="font-mono">2×</b> Yassa poulet</p>
            <p className="mt-1 text-[13px]"><b className="font-mono">1×</b> Jus de bissap</p>
            <div className="mt-3 flex items-center justify-between"><Stamp status="nouvelle" /><span className="font-mono text-[13px] font-bold">5 700 F</span></div>
          </div>
        </Ticket>
        <div className="mt-3 flex h-11 items-center justify-center rounded-md bg-brand text-[14px] font-semibold text-white">Accepter</div>
      </div>
    ),
  },
  {
    title: "Suivez votre activité depuis votre tableau de bord",
    text: "La caisse du jour, les commandes en cours et ce qui demande votre attention, sur ordinateur comme sur téléphone.",
    preview: (
      <Ticket>
        <div className="px-5 pb-5 pt-4">
          <div className="flex justify-between font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted"><span>Caisse du jour</span><span>21:30</span></div>
          <p className="mt-2 font-display text-[34px] font-bold leading-none tracking-[-0.03em] text-navy">214 800 F</p>
          <p className="mt-1.5 text-[13px] text-ink-2">encaissés · <b className="text-brand-700">9 500 F</b> à encaisser</p>
          <div className="mt-4 flex h-12 items-end gap-[3px]">{[10, 16, 34, 52, 40, 24, 20, 30, 56, 78, 92, 64].map((h, i) => <span key={i} className={cn("flex-1 rounded-t-[2px]", i === 11 ? "bg-brand" : "bg-navy/75")} style={{ height: `${h}%` }} />)}</div>
          <div className="cut-line mt-4" />
          <dl className="mt-3 grid grid-cols-3 text-[12px]"><div><dt className="text-muted">Commandes</dt><dd className="font-mono text-[14px] font-bold">61</dd></div><div><dt className="text-muted">Panier</dt><dd className="font-mono text-[14px] font-bold">3 521 F</dd></div><div><dt className="text-muted">En cours</dt><dd className="font-mono text-[14px] font-bold">4</dd></div></dl>
        </div>
      </Ticket>
    ),
  },
];

export function StepsSection() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((a) => (a + 1) % STEPS.length), 5000);
    return () => clearInterval(t);
  }, [auto]);

  const pick = (i: number) => { setActive(i); setAuto(false); };

  return (
    <section id="comment-ca-marche" className="scroll-mt-16 border-t border-line bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <Reveal className="max-w-3xl">
          <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-brand-700">Comment ça marche</p>
          <h2 className="mt-3 font-display text-[30px] font-bold leading-[1.08] tracking-[-0.03em] text-navy sm:text-[40px]">Votre restaurant connecté en quelques étapes.</h2>
        </Reveal>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <ol className="relative">
            <span aria-hidden className="absolute bottom-6 left-[15px] top-6 w-px bg-line" />
            {STEPS.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.title} className="relative">
                  <button type="button" onClick={() => pick(i)} aria-expanded={on} className="group flex w-full gap-4 py-4 text-left">
                    <span className={cn("relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-[12px] font-bold transition-colors duration-200", on ? "bg-brand text-white" : i < active ? "bg-navy text-white" : "bg-white text-muted ring-1 ring-line group-hover:text-navy")}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="pt-1">
                      <span className={cn("block font-display text-[18px] font-bold leading-snug transition-colors", on ? "text-navy" : "text-ink-2 group-hover:text-navy")}>{s.title}</span>
                      <span className={cn("grid transition-[grid-template-rows,opacity] duration-300", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                        <span className="overflow-hidden"><span className="block pt-1.5 text-[15px] leading-relaxed text-ink-2">{s.text}</span></span>
                      </span>
                    </span>
                  </button>
                  {/* Aperçu sous l'étape, sur mobile */}
                  {on && <div className="animate-in mb-4 ml-12 rounded-xl bg-canvas p-4 lg:hidden">{s.preview}</div>}
                </li>
              );
            })}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-28 rounded-xl bg-canvas p-8">
              <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">Étape {String(active + 1).padStart(2, "0")} / 04</p>
              <div key={active} className="animate-in mx-auto max-w-[360px]">{STEPS[active].preview}</div>
              <div className="mt-6 flex gap-1.5">
                {STEPS.map((_, i) => <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i <= active ? "bg-brand" : "bg-line")} />)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
