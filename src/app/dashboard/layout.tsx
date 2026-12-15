"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  LayoutDashboard, ReceiptText, Boxes, UtensilsCrossed, QrCode, Settings, ExternalLink, Bell, LogOut, Menu as MenuIcon, X,
} from "lucide-react";
import { Logo, Switch, useHydrated } from "@/components/ui";
import { stockLevel, useServio } from "@/lib/store";
import { channelLabel, cn, fcfa } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/dashboard/commandes", label: "Commandes", icon: ReceiptText, badge: "orders" as const },
  { href: "/dashboard/stock", label: "Stock", icon: Boxes, badge: "stock" as const },
  { href: "/dashboard/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/dashboard/tables", label: "Tables & QR", icon: QrCode },
  { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const restaurant = useServio((s) => s.restaurant);
  const updateRestaurant = useServio((s) => s.updateRestaurant);
  const orders = useServio((s) => s.orders);
  const stock = useServio((s) => s.stock);

  const newCount = orders.filter((o) => o.status === "nouvelle").length;
  const lowCount = stock.filter((s) => stockLevel(s) !== "ok").length;

  useEffect(() => setMobileOpen(false), [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5"><Logo light /></div>

      <div className="mx-3 mb-4 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl text-sm font-semibold text-white" style={{ background: restaurant.logoColor }}>
            {restaurant.name.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{restaurant.name}</p>
            <p className={cn("text-xs", restaurant.isOpen ? "text-emerald-300" : "text-white/50")}>{restaurant.isOpen ? "Ouvert · reçoit les commandes" : "Fermé"}</p>
          </div>
          <Switch checked={restaurant.isOpen} onChange={(v) => updateRestaurant({ isOpen: v })} label="Ouvert / fermé" />
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {nav.map((item) => {
          const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
          const count = item.badge === "orders" ? newCount : item.badge === "stock" ? lowCount : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                active ? "bg-brand text-white shadow-[0_8px_20px_-10px_rgba(255,91,31,.9)]" : "text-white/65 hover:bg-white/[0.08] hover:text-white",
              )}
            >
              <item.icon size={18} strokeWidth={active ? 2.2 : 1.9} />
              <span className="flex-1">{item.label}</span>
              {hydrated && count > 0 && (
                <span className={cn(
                  "min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-5 tabular",
                  item.badge === "orders" ? "bg-white text-brand" : active ? "bg-white/20 text-white" : "bg-white/10 text-white",
                )}>{count}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-0.5 p-3">
        <Link href={`/r/${restaurant.slug}`} target="_blank" className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-white/60 hover:bg-white/[0.08] hover:text-white">
          <ExternalLink size={18} strokeWidth={1.9} /> Voir mon mini-site
        </Link>
        <Link href="/login" className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-white/45 hover:bg-white/[0.08] hover:text-white">
          <LogOut size={18} strokeWidth={1.9} /> Déconnexion
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh">
      {/* Sidebar desktop */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/5 bg-[#102d56] shadow-[12px_0_40px_-32px_rgba(16,45,86,.8)] lg:block">{sidebar}</aside>

      {/* Sidebar mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 animate-in" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-[#102d56] text-white shadow-pop animate-in">
            <button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 rounded-lg p-1.5 text-muted hover:bg-line-2" aria-label="Fermer"><X size={18} /></button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64 print:pl-0">
        <header className="no-print sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-line/80 bg-canvas/90 px-8 backdrop-blur-xl lg:flex">
          <div>
            <p className="text-sm font-semibold">{restaurant.name}</p>
            <p className="text-xs text-muted">Tableau de gestion</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={cn("inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-medium", restaurant.isOpen ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-line bg-surface text-muted")}>
              <span className={cn("h-1.5 w-1.5 rounded-full", restaurant.isOpen ? "bg-emerald-500" : "bg-muted")} />
              {restaurant.isOpen ? "Service ouvert" : "Service fermé"}
            </span>
            {hydrated && newCount > 0 && (
              <Link href="/dashboard/commandes" className="relative grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-ink-2 transition hover:border-brand/30 hover:text-brand" aria-label={`${newCount} nouvelles commandes`}>
                <Bell size={17} />
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{newCount}</span>
              </Link>
            )}
            <div className="ml-1 grid h-9 w-9 place-items-center rounded-xl text-sm font-bold text-white" style={{ background: restaurant.logoColor }}>
              CF
            </div>
          </div>
        </header>
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-1.5 hover:bg-line-2" aria-label="Menu"><MenuIcon size={20} /></button>
          <Logo />
          {hydrated && newCount > 0 && (
            <Link href="/dashboard/commandes" className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white">
              <Bell size={13} /> {newCount}
            </Link>
          )}
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {hydrated ? children : <PageSkeleton />}
        </main>
      </div>

      {hydrated && <NewOrderToaster />}
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-56 rounded-lg bg-line" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-line/60" />)}</div>
      <div className="h-72 rounded-2xl bg-line/60" />
    </div>
  );
}

/** Notifie le personnel quand une nouvelle commande arrive (QR table ou mini-site). */
function NewOrderToaster() {
  const orders = useServio((s) => s.orders);
  const seen = useRef<Set<string> | null>(null);
  const [toast, setToast] = useState<null | { id: string; title: string; text: string }>(null);

  useEffect(() => {
    if (seen.current === null) { seen.current = new Set(orders.map((o) => o.id)); return; }
    const fresh = orders.find((o) => !seen.current!.has(o.id));
    orders.forEach((o) => seen.current!.add(o.id));
    if (fresh) {
      setToast({
        id: fresh.id,
        title: `Nouvelle commande #${fresh.number}`,
        text: `${fresh.tableName ?? channelLabel[fresh.channel]} · ${fresh.items.reduce((s, i) => s + i.quantity, 0)} article(s) · ${fcfa(fresh.total)}`,
      });
      beep();
      const t = setTimeout(() => setToast(null), 6000);
      return () => clearTimeout(t);
    }
  }, [orders]);

  if (!toast) return null;
  return (
    <Link
      href="/dashboard/commandes"
      onClick={() => setToast(null)}
      className="fixed bottom-5 right-5 z-50 flex w-[340px] max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-2xl bg-ink p-4 text-white shadow-pop animate-in"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand animate-pulse-ring"><Bell size={18} /></span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{toast.title}</span>
        <span className="block truncate text-[13px] text-white/70">{toast.text}</span>
      </span>
    </Link>
  );
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.18].forEach((delay, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + delay);
      o.stop(ctx.currentTime + delay + 0.3);
    });
  } catch {}
}
