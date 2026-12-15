/**
 * Signature visuelle SERVIO : le ticket.
 * Un bon de commande détaché du carnet — bord perforé, numéros à chasse fixe, tampon de statut.
 * Utilisé partout où une commande apparaît (gérant, caisse, cuisine, client).
 */
import type { CSSProperties, ReactNode } from "react";
import type { Order, OrderStatus } from "@/lib/types";
import { cn, fcfa } from "@/lib/utils";

export function Ticket({ children, className, tone = "paper" }: { children: ReactNode; className?: string; tone?: "paper" | "night" }) {
  return (
    <div className={cn("ticket-shadow", className)}>
      <div className={cn("ticket-edge rounded-t-[10px]", tone === "paper" ? "bg-white text-ink" : "bg-navy-900 text-white")}>{children}</div>
    </div>
  );
}

const STAMP: Record<OrderStatus, { label: string; cls: string }> = {
  nouvelle: { label: "Nouvelle", cls: "border-brand text-brand-700" },
  preparation: { label: "En cuisine", cls: "border-navy text-navy" },
  prete: { label: "Prête", cls: "border-ok text-ok" },
  terminee: { label: "Servie", cls: "border-line text-muted" },
  annulee: { label: "Annulée", cls: "border-bad/40 text-bad" },
};

/** Tampon de statut : petit, encadré, en capitales à chasse fixe. */
export function Stamp({ status, late, className }: { status: OrderStatus; late?: boolean; className?: string }) {
  const s = late ? { label: "En retard", cls: "border-bad text-bad" } : STAMP[status];
  return (
    <span key={s.label} className={cn("animate-stamp inline-flex h-6 items-center rounded-[4px] border-[1.5px] px-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.06em]", s.cls, className)}>
      {s.label}
    </span>
  );
}

/** Numéro de commande : toujours à chasse fixe, sur 3 chiffres. */
export function OrderNo({ n, className }: { n: number; className?: string }) {
  return <span className={cn("font-mono font-bold tabular", className)}>#{String(n).padStart(3, "0")}</span>;
}

export function whereLabel(o: Pick<Order, "channel" | "tableName" | "customerName">) {
  if (o.channel === "table") return o.tableName ?? "Table";
  if (o.channel === "livraison") return `Livraison${o.customerName ? ` · ${o.customerName}` : ""}`;
  if (o.channel === "emporter") return `À emporter${o.customerName ? ` · ${o.customerName}` : ""}`;
  return "Comptoir";
}

/** Ticket de commande compact, pour le rail du service. */
export function OrderTicket({ order, minutes, late, onClick, className, style }: { order: Order; minutes: number; late?: boolean; onClick?: () => void; className?: string; style?: CSSProperties }) {
  const lines = order.items.slice(0, 3);
  const more = order.items.length - lines.length;
  return (
    <button type="button" onClick={onClick} style={style} className={cn("group block w-full text-left transition-transform duration-150 active:scale-[0.98]", className)}>
      <Ticket className={cn(late && "[&>div]:bg-[linear-gradient(to_right,var(--color-bad)_3px,white_3px)]")}>
        <div className="px-3.5 pb-3 pt-3">
          <div className="flex items-center justify-between gap-2">
            <OrderNo n={order.number} className="text-[15px] text-ink" />
            <span className={cn("font-mono text-[12px] tabular", late ? "font-bold text-bad" : "text-muted")}>{minutes} min</span>
          </div>
          <p className="mt-0.5 truncate text-[13px] font-medium text-ink-2">{whereLabel(order)}</p>
          <div className="cut-line my-2.5" />
          <ul className="space-y-1 text-[13px] text-ink">
            {lines.map((i) => (
              <li key={i.dishId} className="flex gap-2">
                <span className="w-5 shrink-0 font-mono text-[12px] font-bold tabular text-muted">{i.quantity}×</span>
                <span className="truncate">{i.name}</span>
              </li>
            ))}
            {more > 0 && <li className="pl-7 text-[12px] text-muted">+ {more} autre{more > 1 ? "s" : ""}</li>}
          </ul>
          <div className="mt-3 flex items-center justify-between gap-2">
            <Stamp status={order.status} late={late} />
            <span className="font-mono text-[12.5px] font-bold tabular text-ink">{fcfa(order.total)}</span>
          </div>
        </div>
      </Ticket>
    </button>
  );
}
