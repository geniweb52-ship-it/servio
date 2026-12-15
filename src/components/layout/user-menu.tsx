"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChefHat, ChevronDown, LayoutDashboard, LogOut, Monitor, Shield, Volume2, VolumeX } from "lucide-react";
import { Avatar, Switch } from "@/components/ui";
import { can, roleLabel } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { usePrefs } from "@/lib/prefs";
import { logout } from "@/lib/services/auth";
import { useServio } from "@/lib/store/restaurant";
import { cn } from "@/lib/utils";

/** Menu du compte : espaces accessibles, son, déconnexion. */
export function UserMenu({ dark, compact }: { dark?: boolean; compact?: boolean }) {
  const user = useSession((s) => s.user);
  const restaurant = useServio((s) => s.restaurant);
  const { soundEnabled, set } = usePrefs();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, [open]);

  if (!user) return null;
  const spaces = [
    { href: "/dashboard", label: "Gestion", icon: LayoutDashboard, ok: can(user.role, "dashboard.view") },
    { href: "/caisse", label: "Caisse", icon: Monitor, ok: can(user.role, "pos.use") },
    { href: "/cuisine", label: "Écran cuisine", icon: ChefHat, ok: can(user.role, "kitchen.use") },
    { href: "/admin", label: "Console plateforme", icon: Shield, ok: can(user.role, "platform.admin") },
  ].filter((s) => s.ok);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Mon compte"
        className={cn("flex items-center gap-2.5 rounded-xl p-1 pr-2 transition", dark ? "hover:bg-white/10" : "hover:bg-line-2")}
      >
        <Avatar name={user.name} size="sm" />
        {!compact && (
          <span className="hidden text-left leading-tight md:block">
            <span className={cn("block text-sm font-semibold", dark ? "text-white" : "text-ink")}>{user.name}</span>
            <span className={cn("block text-xs", dark ? "text-white/55" : "text-muted")}>{roleLabel[user.role]}</span>
          </span>
        )}
        <ChevronDown size={15} className={cn("hidden transition md:block", dark ? "text-white/50" : "text-muted", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-line bg-surface p-2 text-ink shadow-pop animate-pop">
          <div className="flex items-center gap-3 rounded-xl bg-canvas p-3">
            <Avatar name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
              <p className="mt-0.5 text-xs font-medium text-brand-700">{roleLabel[user.role]}{user.role !== "super_admin" && restaurant.name ? ` · ${restaurant.name}` : ""}</p>
            </div>
          </div>
          {spaces.length > 1 && (
            <div className="mt-2 border-t border-line pt-2">
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-subtle">Mes espaces</p>
              {spaces.map((s) => (
                <Link key={s.href} href={s.href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-2 hover:bg-line-2 hover:text-ink">
                  <s.icon size={16} /> {s.label}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-2 flex items-center justify-between border-t border-line px-2.5 pb-1 pt-3">
            <span className="flex items-center gap-2.5 text-sm font-medium text-ink-2">
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />} Son des commandes
            </span>
            <Switch size="sm" checked={soundEnabled} onChange={(v) => set({ soundEnabled: v })} label="Son des nouvelles commandes" />
          </div>
          <button
            onClick={() => { logout(); router.push("/connexion"); }}
            className="mt-2 flex w-full items-center gap-2.5 rounded-lg border-t border-line px-2.5 py-2.5 text-sm font-semibold text-bad hover:bg-bad-50"
          >
            <LogOut size={16} /> Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
