"use client";

import { ChefHat, CreditCard, Minus, Plus, ShoppingBag, Store, Trash2, UtensilsCrossed, X } from "lucide-react";
import { Button, DishImage, Input, Select } from "@/components/ui";
import type { Dish, OrderChannel, Table } from "@/lib/types";
import { cn, fcfa } from "@/lib/utils";

export interface TicketLine { dishId: string; quantity: number; note?: string }
export type PosChannel = Extract<OrderChannel, "table" | "comptoir" | "emporter">;

const CHANNELS: { value: PosChannel; label: string; icon: typeof Store }[] = [
  { value: "comptoir", label: "Comptoir", icon: Store },
  { value: "table", label: "Sur table", icon: UtensilsCrossed },
  { value: "emporter", label: "À emporter", icon: ShoppingBag },
];

/** Ticket en cours de saisie à la caisse. */
export function Ticket({
  lines, dishes, tables, channel, setChannel, tableId, setTableId, customer, setCustomer, note, setNote,
  onQty, onClear, onSend, onPay, busy, onClose, capacityLeft,
}: {
  lines: TicketLine[]; dishes: Dish[]; tables: Table[];
  channel: PosChannel; setChannel: (c: PosChannel) => void;
  tableId: string; setTableId: (id: string) => void;
  customer: string; setCustomer: (v: string) => void;
  note: string; setNote: (v: string) => void;
  onQty: (dishId: string, delta: number) => void; onClear: () => void;
  onSend: () => void; onPay: () => void; busy: boolean; onClose?: () => void;
  capacityLeft: (d: Dish) => number;
}) {
  const rows = lines.map((l) => ({ ...l, dish: dishes.find((d) => d.id === l.dishId)! })).filter((l) => l.dish);
  const total = rows.reduce((s, l) => s + l.dish.price * l.quantity, 0);
  const count = rows.reduce((s, l) => s + l.quantity, 0);
  const invalid = rows.length === 0 || (channel === "table" && !tableId);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
        <div>
          <p className="font-display text-lg font-extrabold">Ticket</p>
          <p className="text-xs text-muted">{count ? `${count} article${count > 1 ? "s" : ""}` : "Aucun article"}</p>
        </div>
        <div className="flex gap-1">
          {rows.length > 0 && <Button size="sm" variant="ghost" onClick={onClear} className="text-bad hover:bg-bad-50 hover:text-bad"><Trash2 size={15} /> Vider</Button>}
          {onClose && <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-line-2" aria-label="Fermer le ticket"><X size={18} /></button>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 px-4">
        {CHANNELS.map((c) => (
          <button key={c.value} onClick={() => setChannel(c.value)} aria-pressed={channel === c.value}
            className={cn("flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border text-xs font-semibold transition",
              channel === c.value ? "border-navy bg-navy text-white" : "border-line bg-surface text-ink-2 hover:border-navy/30")}>
            <c.icon size={17} />{c.label}
          </button>
        ))}
      </div>
      <div className="mt-2 px-4">
        {channel === "table" ? (
          <Select value={tableId} onChange={(e) => setTableId(e.target.value)} aria-label="Table">
            <option value="">Choisir la table…</option>
            {tables.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.zone}</option>)}
          </Select>
        ) : (
          <Input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder={channel === "emporter" ? "Nom du client (facultatif)" : "Nom / repère (facultatif)"} />
        )}
      </div>

      <ul className="thin-scrollbar mt-3 min-h-0 flex-1 divide-y divide-line overflow-y-auto border-y border-line px-4">
        {rows.length === 0 && (
          <li className="flex flex-col items-center py-12 text-center text-sm text-muted">
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-line-2"><ShoppingBag size={20} /></span>
            Touchez un plat pour l'ajouter au ticket.
          </li>
        )}
        {rows.map((l) => (
          <li key={l.dishId} className="flex items-center gap-3 py-2.5 animate-in">
            <DishImage name={l.dish.name} image={l.dish.image} className="h-11 w-11" rounded="rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{l.dish.name}</p>
              <p className="text-xs text-muted tabular">{fcfa(l.dish.price)} × {l.quantity}</p>
            </div>
            <div className="flex items-center rounded-xl border border-line">
              <button onClick={() => onQty(l.dishId, -1)} className="grid h-9 w-9 place-items-center text-ink-2 active:scale-90" aria-label="Retirer un">{l.quantity === 1 ? <Trash2 size={14} /> : <Minus size={14} />}</button>
              <span className="w-6 text-center text-sm font-bold tabular">{l.quantity}</span>
              <button onClick={() => onQty(l.dishId, 1)} disabled={capacityLeft(l.dish) <= 0} className="grid h-9 w-9 place-items-center text-ink-2 active:scale-90 disabled:opacity-30" aria-label="Ajouter un"><Plus size={14} /></button>
            </div>
            <p className="w-20 text-right text-sm font-bold tabular">{fcfa(l.dish.price * l.quantity)}</p>
          </li>
        ))}
      </ul>

      <div className="space-y-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Instruction pour la cuisine (facultatif)" />
        <div className="flex items-end justify-between">
          <span className="text-sm font-semibold text-muted">Total</span>
          <span className="font-display text-3xl font-extrabold tabular">{fcfa(total)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" variant="secondary" onClick={onSend} disabled={invalid || busy}><ChefHat size={18} /> Envoyer</Button>
          <Button size="lg" onClick={onPay} disabled={invalid || busy}><CreditCard size={18} /> Encaisser</Button>
        </div>
        {channel === "table" && !tableId && rows.length > 0 && <p className="text-center text-xs font-medium text-warn">Choisissez la table pour continuer.</p>}
      </div>
    </div>
  );
}
