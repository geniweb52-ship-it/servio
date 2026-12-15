import { ArrowDownLeft, ArrowUpRight, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { unitLabel } from "@/lib/domain/stock";
import type { MovementType, StockMovement } from "@/lib/types";
import { clock, cn, num, shortDate } from "@/lib/utils";

export const movementMeta: Record<MovementType, { label: string; icon: typeof ShoppingCart; cls: string }> = {
  entree: { label: "Entrée", icon: ArrowDownLeft, cls: "bg-ok-50 text-ok" },
  sortie: { label: "Sortie", icon: ArrowUpRight, cls: "bg-bad-50 text-bad" },
  vente: { label: "Vente", icon: ShoppingCart, cls: "bg-brand-50 text-brand-700" },
  ajustement: { label: "Ajustement", icon: SlidersHorizontal, cls: "bg-navy-50 text-navy" },
};

export function MovementRow({ m, name, unit }: { m: StockMovement; name?: string; unit: string }) {
  const M = movementMeta[m.type];
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", M.cls)}><M.icon size={16} /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name ?? M.label}</p>
        <p className="truncate text-xs text-muted">
          {name ? `${M.label} · ` : ""}{m.orderNumber ? `commande #${m.orderNumber}` : m.reason ?? "—"}{m.userName ? ` · ${m.userName}` : ""}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className={cn("text-sm font-bold tabular", m.quantity > 0 ? "text-ok" : "text-ink")}>
          {m.quantity > 0 ? "+" : ""}{num(m.quantity)} <span className="text-xs font-medium text-muted">{unitLabel(unit, m.quantity)}</span>
        </p>
        <p className="text-xs text-muted tabular">{shortDate(m.createdAt)} · {clock(m.createdAt)}</p>
      </div>
    </li>
  );
}
