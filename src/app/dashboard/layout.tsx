"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  BarChart3, Bell, Boxes, ChefHat, CreditCard, ExternalLink, LayoutDashboard, Monitor, QrCode, ReceiptText, Settings, UsersRound, UtensilsCrossed,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/app-shell";
import { RoleGuard } from "@/components/layout/guard";
import { Switch, toast } from "@/components/ui";
import { can } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { stockLevel } from "@/lib/domain/stock";
import { itemsCount } from "@/lib/domain/orders";
import { useNewOrders } from "@/lib/hooks";
import { useRealtime } from "@/lib/realtime";
import { RealtimeBadge } from "@/components/layout/realtime-badge";
import { setOpen } from "@/lib/services/restaurant";
import { useServio } from "@/lib/store/restaurant";
import { cn, fcfa, orderOrigin } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { errorMessage } from "@/lib/api/client";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard perm="dashboard.view">
      <Shell>{children}</Shell>
    </RoleGuard>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const role = useSession((s) => s.user?.role);
  const restaurant = useServio((s) => s.restaurant);
  const newCount = useServio((s) => s.orders.filter((o) => o.status === "nouvelle").length);
  const alertCount = useServio((s) => s.stock.filter((i) => stockLevel(i) !== "ok").length);
  const status = useRealtime();

  useNewOrders((o) => toast.order(`Nouvelle commande #${o.number}`, {
    text: `${orderOrigin(o)} · ${itemsCount(o)} article(s) · ${fcfa(o.total)}`,
    action: { label: "Voir la commande", onClick: () => router.push("/dashboard/commandes") },
  }), { ignoreStaffOrders: true });

  const all: (NavItem & { show: boolean })[] = [
    { href: "/dashboard", label: "Tableau de bord", short: "Accueil", icon: LayoutDashboard, exact: true, section: "Pilotage", show: true },
    { href: "/dashboard/rapports", label: "Rapports", icon: BarChart3, section: "Pilotage", show: can(role, "reports.view") },
    { href: "/dashboard/commandes", label: "Commandes", icon: ReceiptText, badge: newCount, section: "Opérations", show: can(role, "orders.manage") },
    { href: "/dashboard/stock", label: "Stock", icon: Boxes, badge: alertCount, badgeTone: "warn", section: "Opérations", show: can(role, "stock.manage") },
    { href: "/dashboard/menu", label: "Menu & recettes", short: "Menu", icon: UtensilsCrossed, section: "Opérations", show: can(role, "menu.manage") },
    { href: "/dashboard/tables", label: "Tables & QR codes", icon: QrCode, section: "Opérations", show: can(role, "tables.manage", restaurant) },
    { href: "/dashboard/equipe", label: "Équipe", icon: UsersRound, section: "Administration", show: can(role, "team.manage") },
    { href: "/dashboard/parametres", label: "Paramètres", icon: Settings, section: "Administration", show: can(role, "settings.manage") },
    { href: "/dashboard/abonnement", label: "Abonnement", icon: CreditCard, section: "Administration", show: can(role, "subscription.manage") },
  ];
  const nav = all.filter((n) => n.show);

  const toggleOpen = async (v: boolean) => {
    try { await setOpen(v); toast.success(v ? "Service ouvert" : "Service fermé", { text: v ? "Les clients peuvent commander." : "Les clients voient le menu sans pouvoir commander." }); }
    catch (e) { toast.error("Impossible de changer le statut", { text: errorMessage(e) }); }
  };

  return (
    <AppShell
      spaceLabel="Gestion du restaurant"
      nav={nav}
      mobileTabs={["/dashboard", "/dashboard/commandes", "/dashboard/stock", "/dashboard/menu"]}
      sidebarTop={
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-base font-extrabold text-white" style={{ background: restaurant.logoColor }}>
              {restaurant.name.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{restaurant.name}</p>
              <p className={cn("text-xs font-medium", restaurant.isOpen ? "text-[#5be39a]" : "text-white/45")}>{restaurant.isOpen ? "Ouvert" : "Fermé"}</p>
            </div>
            {can(role, "settings.manage") && <Switch size="sm" checked={restaurant.isOpen} onChange={toggleOpen} label="Ouvrir ou fermer le service" />}
          </div>
        </div>
      }
      sidebarBottom={
        <div className="space-y-0.5">
          <ShellLink href="/caisse" icon={Monitor} label="Ouvrir la caisse" />
          <ShellLink href="/cuisine" icon={ChefHat} label="Écran cuisine" />
          <ShellLink href={`/r/${restaurant.slug}`} icon={ExternalLink} label="Voir mon mini-site" external />
        </div>
      }
      topbar={
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-bold leading-tight text-ink">{restaurant.name}</p>
            <p className="truncate text-xs text-muted">{restaurant.isOpen ? "Ouvert" : "Fermé"} · {restaurant.city}</p>
          </div>
          <span className={cn("hidden h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold md:inline-flex",
            restaurant.isOpen ? "border-ok/25 bg-ok-50 text-ok" : "border-line bg-surface text-muted")}>
            <span className={cn("h-1.5 w-1.5 rounded-full", restaurant.isOpen ? "bg-ok" : "bg-subtle")} />
            {restaurant.isOpen ? "Service ouvert" : "Service fermé"}
          </span>
          <RealtimeBadge status={status} />
          <Link href="/dashboard/commandes" className="relative ml-auto grid h-10 w-10 place-items-center rounded-xl text-ink-2 transition hover:bg-line-2 hover:text-ink" aria-label={`${newCount} nouvelles commandes`}>
            <Bell size={19} />
            {newCount > 0 && <span className="absolute right-1 top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white ring-2 ring-canvas">{newCount}</span>}
          </Link>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}

function ShellLink({ href, icon: Icon, label, external }: { href: string; icon: typeof Monitor; label: string; external?: boolean }) {
  return (
    <Link href={href} target={external ? "_blank" : undefined}
      className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-white/60 transition hover:bg-white/[0.07] hover:text-white">
      <Icon size={17} strokeWidth={1.9} /> {label}
    </Link>
  );
}
