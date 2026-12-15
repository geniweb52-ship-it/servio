"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu as MenuIcon, MoreHorizontal, X, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/ui";
import { IS_MOCK } from "@/lib/config";
import { cn } from "@/lib/utils";
import { UserMenu } from "./user-menu";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  badgeTone?: "brand" | "warn";
  exact?: boolean;
  section?: string;
  /** Libellé court pour la barre inférieure mobile. */
  short?: string;
}

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * Coque des espaces de gestion : barre latérale bleu nuit (ordinateur),
 * barre supérieure, navigation inférieure + tiroir (mobile), transition de page.
 */
export function AppShell({ nav, mobileTabs, sidebarTop, sidebarBottom, topbar, children, spaceLabel }: {
  nav: NavItem[];
  /** 4 onglets maximum pour la barre inférieure mobile (le 5e = « Plus »). */
  mobileTabs: string[];
  sidebarTop?: ReactNode;
  sidebarBottom?: ReactNode;
  topbar?: ReactNode;
  children: ReactNode;
  spaceLabel: string;
}) {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [pathname]);

  const sections = [...new Set(nav.map((n) => n.section ?? ""))];

  const navList = (onDark = true) => (
    <nav className="space-y-5" aria-label="Navigation principale">
      {sections.map((sec) => (
        <div key={sec}>
          {sec && <p className={cn("mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider", onDark ? "text-white/35" : "text-subtle")}>{sec}</p>}
          <div className="space-y-0.5">
            {nav.filter((n) => (n.section ?? "") === sec).map((item) => {
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.href} href={item.href} aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all duration-150",
                    active ? "bg-brand text-white shadow-brand" : "text-white/65 hover:bg-white/[0.07] hover:text-white",
                  )}
                >
                  <item.icon size={18} strokeWidth={active ? 2.3 : 1.9} className="shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {!!item.badge && (
                    <span className={cn(
                      "min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-5 tabular",
                      active ? "bg-white text-brand-700" : item.badgeTone === "warn" ? "bg-warn/90 text-white" : "bg-brand text-white",
                    )}>{item.badge}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[68px] shrink-0 items-center justify-between px-5">
        <Link href={nav[0]?.href ?? "/"} aria-label="Accueil"><Logo dark size="sm" /></Link>
        {IS_MOCK && <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/60" title="Données de démonstration">Démo</span>}
      </div>
      {sidebarTop && <div className="px-3 pb-4">{sidebarTop}</div>}
      <div className="thin-scrollbar flex-1 overflow-y-auto px-3 pb-4">{navList()}</div>
      {sidebarBottom && <div className="border-t border-white/[0.08] p-3">{sidebarBottom}</div>}
    </div>
  );

  const tabs = mobileTabs.map((href) => nav.find((n) => n.href === href)).filter((n): n is NavItem => !!n);

  return (
    <div className="min-h-dvh">
      {/* Barre latérale — ordinateur */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[264px] bg-navy lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(120%_60%_at_0%_0%,rgb(47_95_179/0.35),transparent_60%)]" />
        <div className="relative h-full">{sidebar}</div>
      </aside>

      {/* Tiroir — mobile / tablette */}
      {drawer && (
        <div className="fixed inset-0 z-[55] lg:hidden">
          <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-[2px] animate-fade" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] bg-navy shadow-pop animate-drawer-left">
            <button onClick={() => setDrawer(false)} className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-xl text-white/70 hover:bg-white/10" aria-label="Fermer le menu"><X size={18} /></button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px] print:pl-0">
        <header className="no-print sticky top-0 z-20 border-b border-line/70 bg-canvas/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:h-[68px] lg:px-8">
            <button onClick={() => setDrawer(true)} className="-ml-1 grid h-10 w-10 place-items-center rounded-xl text-ink hover:bg-line-2 lg:hidden" aria-label="Ouvrir le menu"><MenuIcon size={21} /></button>
            <div className="min-w-0 flex-1">{topbar ?? <p className="font-display text-sm font-bold">{spaceLabel}</p>}</div>
            <UserMenu />
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
          <div key={pathname} className="animate-in">{children}</div>
        </main>
      </div>

      {/* Navigation inférieure — mobile */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(16_38_79/0.25)] backdrop-blur-xl md:hidden" aria-label="Navigation rapide">
        <div className="grid grid-cols-5">
          {tabs.map((t) => {
            const active = isActive(pathname, t);
            return (
              <Link key={t.href} href={t.href} className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition", active ? "text-brand-700" : "text-muted")}>
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" />}
                <span className="relative">
                  <t.icon size={21} strokeWidth={active ? 2.3 : 1.9} />
                  {!!t.badge && <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">{t.badge}</span>}
                </span>
                <span className="max-w-full truncate px-1">{t.short ?? t.label}</span>
              </Link>
            );
          })}
          <button onClick={() => setDrawer(true)} className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted">
            <MoreHorizontal size={21} /> Plus
          </button>
        </div>
      </nav>
    </div>
  );
}
