"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui";
import { IS_MOCK } from "@/lib/config";
import { useServio } from "@/lib/store/restaurant";
import { cn } from "@/lib/utils";
import { UserMenu } from "./user-menu";

/** Coque plein écran pour les postes de travail (caisse, cuisine). */
export function FocusShell({ title, icon, center, right, children, dark }: {
  title: string; icon: ReactNode; center?: ReactNode; right?: ReactNode; children: ReactNode; dark?: boolean;
}) {
  const restaurant = useServio((s) => s.restaurant);
  return (
    <div className={cn("flex min-h-dvh flex-col", dark ? "bg-navy-950" : "bg-canvas")}>
      <header className={cn("sticky top-0 z-30 border-b backdrop-blur-xl", dark ? "border-white/10 bg-navy-900/90 text-white" : "border-line bg-surface/90")}>
        <div className="flex h-16 items-center gap-3 px-3 sm:px-5">
          <Link href="/" aria-label="SERVIO" className="shrink-0"><LogoMark tile className="h-10 w-10" /></Link>
          <div className="min-w-0">
            <p className={cn("flex items-center gap-1.5 font-display text-[15px] font-extrabold leading-tight", dark ? "text-white" : "text-ink")}>
              <span className={dark ? "text-brand" : "text-brand-700"}>{icon}</span>{title}
              {IS_MOCK && <span className={cn("ml-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider", dark ? "bg-white/10 text-white/60" : "bg-navy-50 text-navy")}>Démo</span>}
            </p>
            <p className={cn("truncate text-xs", dark ? "text-white/55" : "text-muted")}>{restaurant.name}</p>
          </div>
          <div className="mx-auto hidden md:block">{center}</div>
          <div className="ml-auto flex items-center gap-1.5 md:ml-0">
            {right}
            <UserMenu dark={dark} compact />
          </div>
        </div>
        {center && <div className={cn("border-t px-3 py-2 md:hidden", dark ? "border-white/10" : "border-line")}>{center}</div>}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
