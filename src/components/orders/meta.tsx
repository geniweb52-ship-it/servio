import { Banknote, Bike, CreditCard, ShoppingBag, Store, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { OrderChannel, PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";

export const channelMeta: Record<OrderChannel, { icon: LucideIcon; cls: string }> = {
  table: { icon: UtensilsCrossed, cls: "bg-navy-50 text-navy" },
  comptoir: { icon: Store, cls: "bg-line-2 text-ink-2" },
  emporter: { icon: ShoppingBag, cls: "bg-brand-50 text-brand-700" },
  livraison: { icon: Bike, cls: "bg-[#e8f7f5] text-[#138a80]" },
};

export function ChannelIcon({ channel, size = "md" }: { channel: OrderChannel; size?: "sm" | "md" | "lg" }) {
  const M = channelMeta[channel];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl", M.cls, size === "sm" ? "h-8 w-8" : size === "md" ? "h-10 w-10" : "h-12 w-12")}>
      <M.icon size={size === "sm" ? 15 : size === "md" ? 18 : 22} />
    </span>
  );
}

/** Pastille visuelle des moyens de paiement (sans reproduire les logos officiels). */
export function PaymentGlyph({ method, size = 36 }: { method: PaymentMethod; size?: number }) {
  const common = "grid shrink-0 place-items-center rounded-xl font-display font-extrabold text-white";
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (method === "especes") return <span className={cn(common, "bg-ok")} style={style}><Banknote size={size * 0.5} /></span>;
  if (method === "carte") return <span className={cn(common, "bg-navy")} style={style}><CreditCard size={size * 0.5} /></span>;
  if (method === "wave") return <span className={cn(common, "bg-[#1dc3ff]")} style={style}>W</span>;
  return <span className={cn(common, "bg-[#ff7900]")} style={style}>OM</span>;
}
