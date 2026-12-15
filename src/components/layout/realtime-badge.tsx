"use client";

import type { RealtimeStatus } from "@/lib/realtime";
import { cn } from "@/lib/utils";

export function RealtimeBadge({ status }: { status: RealtimeStatus }) {
  const map = {
    demo: { label: "Démo · synchro locale", cls: "border-navy/10 bg-navy-50 text-navy", dot: "bg-navy-600" },
    connecting: { label: "Connexion…", cls: "border-line bg-surface text-muted", dot: "bg-subtle" },
    live: { label: "Temps réel", cls: "border-ok/25 bg-ok-50 text-ok", dot: "bg-ok" },
    offline: { label: "Hors ligne", cls: "border-bad/25 bg-bad-50 text-bad", dot: "bg-bad" },
  }[status];
  return (
    <span className={cn("hidden h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold lg:inline-flex", map.cls)} title="État de la synchronisation des commandes">
      <span className={cn("h-1.5 w-1.5 rounded-full", map.dot, status === "live" && "animate-pulse")} />{map.label}
    </span>
  );
}
