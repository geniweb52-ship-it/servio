"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { Activity, Bug, CreditCard, ExternalLink, LayoutDashboard, Layers, ScrollText, Server, ShieldCheck, Store, UserCog, UsersRound } from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/app-shell";
import { RoleGuard } from "@/components/layout/guard";
import { useAdminBadges } from "./shared";
import { IS_MOCK } from "@/lib/config";

/** Coque de l'espace All-In-Tech (super-admin) : navigation, pastilles, garde d'accès. */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <RoleGuard perm="platform.admin">
      <Shell>{children}</Shell>
    </RoleGuard>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const { requests, errors, locked, refresh } = useAdminBadges();
  useEffect(() => {
    if (IS_MOCK) return;
    void refresh();
    const t = setInterval(() => void refresh(), 60_000);
    return () => clearInterval(t);
  }, [refresh]);

  const nav: NavItem[] = [
    { href: "/admin", label: "Vue d'ensemble", short: "Accueil", icon: LayoutDashboard, exact: true, section: "Pilotage" },
    { href: "/admin/restaurants", label: "Restaurants", icon: Store, badge: requests, section: "Pilotage" },
    { href: "/admin/comptes", label: "Comptes", icon: UsersRound, badge: locked, badgeTone: "warn", section: "Pilotage" },
    { href: "/admin/paiements", label: "Paiements & factures", short: "Paiements", icon: CreditCard, section: "Finances" },
    { href: "/admin/offres", label: "Offres & tarifs", short: "Offres", icon: Layers, section: "Finances" },
    { href: "/admin/securite", label: "Sécurité", icon: ShieldCheck, section: "Supervision" },
    { href: "/admin/journal", label: "Journal d'activité", short: "Journal", icon: ScrollText, section: "Supervision" },
    { href: "/admin/erreurs", label: "Erreurs", icon: Bug, badge: errors, badgeTone: "warn", section: "Supervision" },
    { href: "/admin/systeme", label: "Système", icon: Server, section: "Supervision" },
    { href: "/admin/compte", label: "Mon compte", icon: UserCog, section: "Moi" },
  ];

  return (
    <AppShell
      spaceLabel="Espace All-In-Tech"
      nav={nav}
      mobileTabs={["/admin", "/admin/restaurants", "/admin/comptes", "/admin/paiements"]}
      sidebarTop={
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white"><Activity size={18} /></span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">All-In-Tech</p>
            <p className="text-xs text-white/50">Administration de la plateforme</p>
          </div>
        </div>
      }
      sidebarBottom={
        <Link href="/" target="_blank" className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-white/60 transition hover:bg-white/[0.07] hover:text-white">
          <ExternalLink size={17} strokeWidth={1.9} /> Voir le site SERVIO
        </Link>
      }
    >
      {IS_MOCK ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted shadow-card">
          L&apos;espace All-In-Tech fonctionne uniquement avec l&apos;API (variable <code>NEXT_PUBLIC_DATA_SOURCE</code> différente de « mock »).
        </div>
      ) : children}
    </AppShell>
  );
}
