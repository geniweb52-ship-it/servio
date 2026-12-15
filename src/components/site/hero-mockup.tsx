import { Boxes, ChefHat, LayoutDashboard, QrCode, ScrollText, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

/* eslint-disable @next/next/no-img-element */
/**
 * Illustration du produit pour le site vitrine (données fictives, purement visuelles).
 * Ordinateur = espace gérant ; téléphone = écran commandes.
 */

const BARS = [22, 30, 46, 64, 52, 38, 34, 48, 70, 86, 78, 58];
const NAV = [
  { icon: LayoutDashboard, label: "Tableau de bord" },
  { icon: ScrollText, label: "Commandes" },
  { icon: Boxes, label: "Stock" },
  { icon: ChefHat, label: "Menu" },
  { icon: QrCode, label: "Tables & QR" },
];
const ORDERS = [
  { name: "Thiéboudienne", meta: "Table 4 · 2 500 F", status: "En préparation", tone: "bg-navy-600" },
  { name: "Yassa poulet ×2", meta: "Retrait · 5 000 F", status: "Nouvelle", tone: "bg-brand" },
  { name: "Mafé bœuf", meta: "Table 2 · 3 000 F", status: "Prête", tone: "bg-ok" },
];

function Laptop() {
  return (
    <div className="w-[600px] rounded-[20px] border-[9px] border-[#151d2e] bg-[#151d2e] shadow-[0_40px_80px_-30px_rgba(16,38,79,.55)]">
      <div className="grid h-[318px] grid-cols-[124px_1fr] overflow-hidden rounded-[10px] bg-white">
        <div className="bg-navy p-3 text-white">
          <div className="mb-5 flex items-center gap-1.5">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-white p-0.5">
              <img src="/brand/servio-mark.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="font-display text-[12px] font-extrabold">Servio<span className="text-brand">.</span></span>
          </div>
          {NAV.map((n, i) => (
            <div key={n.label} className={cn("mb-1 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[8.5px] font-semibold", i === 0 ? "bg-brand text-white" : "text-white/60")}>
              <n.icon size={10} /> {n.label}
            </div>
          ))}
        </div>
        <div className="bg-canvas p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[8px] text-muted">Mardi · service du midi</p>
              <p className="font-display text-[13px] font-extrabold text-navy">Bonjour, Chez Fatou</p>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-ok-50 px-2 py-0.5 text-[7.5px] font-bold text-ok"><span className="h-1.5 w-1.5 rounded-full bg-ok" /> Ouvert</span>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-navy p-2 text-white">
              <p className="text-[7.5px] text-white/60">CA du jour</p>
              <p className="mt-0.5 text-[12px] font-extrabold">186 500 F</p>
              <p className="mt-0.5 flex items-center gap-0.5 text-[7px] font-bold text-brand"><TrendingUp size={8} /> +12 % vs hier</p>
            </div>
            <div className="rounded-lg border border-line bg-white p-2">
              <p className="text-[7.5px] text-muted">Commandes</p>
              <p className="mt-0.5 text-[12px] font-extrabold text-ink">54</p>
              <p className="mt-0.5 text-[7px] font-bold text-ok">7 en cours</p>
            </div>
            <div className="rounded-lg border border-line bg-white p-2">
              <p className="text-[7.5px] text-muted">Stock</p>
              <p className="mt-0.5 text-[12px] font-extrabold text-ink">3 alertes</p>
              <p className="mt-0.5 text-[7px] font-bold text-warn">Oignons, huile…</p>
            </div>
          </div>
          <div className="mt-2 rounded-lg border border-line bg-white p-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[8.5px] font-bold text-ink">Ventes par heure</p>
              <p className="text-[7px] text-muted">FCFA</p>
            </div>
            <div className="mt-2 flex h-[92px] items-end gap-[5px] border-b border-line">
              {BARS.map((h, i) => (
                <div key={i} className={cn("flex-1 rounded-t-[3px]", i === 9 ? "bg-brand" : "bg-navy-600/80")} style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[6.5px] text-subtle"><span>10h</span><span>13h</span><span>16h</span><span>19h</span><span>22h</span></div>
          </div>
        </div>
      </div>
      <div className="mx-auto -mb-[9px] mt-0 h-3 w-[150px] rounded-b-xl bg-[#0c1220]" />
    </div>
  );
}

function Phone({ className }: { className?: string }) {
  return (
    <div className={cn("w-[170px] rounded-[30px] border-[7px] border-[#151d2e] bg-white p-2.5 shadow-[0_30px_60px_-20px_rgba(16,38,79,.55)]", className)}>
      <div className="mx-auto mb-2 h-4 w-14 rounded-b-xl bg-[#151d2e]" />
      <div className="flex items-center justify-between">
        <p className="font-display text-[11px] font-extrabold text-navy">Commandes</p>
        <span className="rounded-full bg-brand px-1.5 text-[8px] font-bold text-white">3</span>
      </div>
      {ORDERS.map((o) => (
        <div key={o.name} className="mt-2 rounded-xl border border-line p-2">
          <p className="text-[9px] font-bold text-ink">{o.name}</p>
          <p className="mt-0.5 text-[8px] text-muted">{o.meta}</p>
          <div className={cn("mt-1.5 rounded-md py-1 text-center text-[7.5px] font-bold text-white", o.tone)}>{o.status}</div>
        </div>
      ))}
    </div>
  );
}

export function HeroMockup() {
  return (
    <div className="relative" aria-hidden>
      {/* Photo du restaurant, maquette posée dessus */}
      <div className="relative h-[300px] overflow-hidden rounded-xl sm:h-[380px] lg:h-[420px]">
        <img
          src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80"
          alt="" className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-navy/10" />
      </div>
      <div className="absolute bottom-6 right-6 hidden origin-bottom-right scale-[0.82] xl:block"><Laptop /></div>
      <Phone className="absolute -bottom-6 left-4 sm:left-8 lg:-left-6" />
    </div>
  );
}
