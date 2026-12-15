"use client";

import { ArrowDownLeft, ArrowUpRight, ClipboardCheck, Pencil, Trash2, UtensilsCrossed } from "lucide-react";
import { Badge, Button, confirm, DishImage, Drawer, ProgressBar, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { dishCapacity, stockFill, stockLevel, stockLevelLabel, unitLabel } from "@/lib/domain/stock";
import { deleteStockItem } from "@/lib/services/stock";
import { useServio } from "@/lib/store/restaurant";
import type { StockItem } from "@/lib/types";
import { fcfa, num } from "@/lib/utils";
import { MovementRow } from "./movement-row";
import type { MoveKind } from "./movement-modal";

/** Fiche d'un article : niveau, valeur, recettes qui l'utilisent, historique. */
export function StockItemDrawer({ item, onClose, onMove, onEdit }: {
  item: StockItem; onClose: () => void; onMove: (k: MoveKind) => void; onEdit: () => void;
}) {
  const movements = useServio((s) => s.movements.filter((m) => m.stockItemId === item.id));
  const dishes = useServio((s) => s.dishes);
  const stock = useServio((s) => s.stock);
  const usedIn = dishes.filter((d) => d.recipe.some((r) => r.stockItemId === item.id));
  const lvl = stockLevel(item);
  const sold7 = -movements.filter((m) => m.type === "vente" && Date.now() - new Date(m.createdAt).getTime() < 7 * 86_400_000).reduce((s, m) => s + m.quantity, 0);

  const remove = async () => {
    const ok = await confirm({
      title: `Supprimer « ${item.name} » ?`,
      text: usedIn.length ? `Cet article est utilisé dans ${usedIn.length} recette(s) : il en sera retiré. L'historique sera perdu.` : "L'historique de ses mouvements sera perdu.",
      confirmLabel: "Supprimer",
    });
    if (!ok) return;
    try { await deleteStockItem(item.id); toast.success("Article supprimé"); onClose(); } catch (e) { toast.error("Suppression impossible", { text: errorMessage(e) }); }
  };

  return (
    <Drawer
      open onClose={onClose} width="lg"
      title={item.name}
      description={`${item.category} · unité : ${item.unit}`}
      footer={<div className="flex w-full gap-2">
        <Button variant="ghost" onClick={remove} className="text-bad hover:bg-bad-50 hover:text-bad" aria-label="Supprimer"><Trash2 size={16} /></Button>
        <Button variant="secondary" onClick={onEdit}><Pencil size={15} /> Modifier</Button>
        <div className="flex-1" />
        <Button variant="secondary" onClick={() => onMove("sortie")} aria-label="Sortie"><ArrowUpRight size={16} /><span className="max-sm:hidden">Sortie</span></Button>
        <Button onClick={() => onMove("entree")}><ArrowDownLeft size={16} /> Entrée</Button>
      </div>}
    >
      <div className="rounded-2xl bg-navy p-5 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-white/55">Disponible</p>
            <p className="mt-1 font-display text-4xl font-extrabold tabular">{num(item.quantity)} <span className="text-lg font-bold text-white/60">{unitLabel(item.unit, item.quantity)}</span></p>
          </div>
          <Badge tone={lvl === "ok" ? "ok" : lvl === "bas" ? "warn" : "bad"} dot>{stockLevelLabel[lvl]}</Badge>
        </div>
        <ProgressBar className="mt-4 bg-white/15" value={stockFill(item)} tone={lvl === "ok" ? "ok" : lvl === "bas" ? "warn" : "bad"} />
        <p className="mt-2 text-xs text-white/55">Seuil d'alerte : {num(item.alertThreshold)} {unitLabel(item.unit, item.alertThreshold)}</p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Mini label="Coût unitaire" value={fcfa(item.unitCost)} />
        <Mini label="Valeur" value={fcfa(item.unitCost * item.quantity)} />
        <Mini label="Vendu (7 j)" value={`${num(sold7)}`} />
      </div>
      <Button variant="soft" className="mt-3 w-full" onClick={() => onMove("inventaire")}><ClipboardCheck size={16} /> Faire l'inventaire de cet article</Button>

      <h3 className="mb-2 mt-7 text-xs font-semibold uppercase tracking-wide text-muted">Utilisé dans {usedIn.length} recette{usedIn.length > 1 ? "s" : ""}</h3>
      {usedIn.length === 0 ? <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-muted">Aucun plat n'utilise cet article. Ajoutez-le à une recette depuis « Menu & recettes ».</p> : (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {usedIn.map((d) => {
            const line = d.recipe.find((r) => r.stockItemId === item.id)!;
            const cap = dishCapacity(d, stock);
            return (
              <li key={d.id} className="flex items-center gap-3 px-3 py-2.5">
                <DishImage name={d.name} image={d.image} className="h-10 w-10" rounded="rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{d.name}</p>
                  <p className="text-xs text-muted">{num(line.quantity)} {unitLabel(item.unit, line.quantity)} par plat</p>
                </div>
                <span className="text-right text-xs text-muted"><b className="block text-sm text-ink tabular">{cap === Infinity ? "∞" : num(cap)}</b>réalisables</span>
              </li>
            );
          })}
        </ul>
      )}

      <h3 className="mb-2 mt-7 text-xs font-semibold uppercase tracking-wide text-muted">Historique des mouvements</h3>
      {movements.length === 0 ? <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-muted">Aucun mouvement pour le moment.</p> : (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {movements.slice(0, 30).map((m) => <MovementRow key={m.id} m={m} unit={item.unit} />)}
        </ul>
      )}
      <p className="mt-6 flex items-center gap-2 text-xs text-muted"><UtensilsCrossed size={13} /> Chaque vente déduit automatiquement les quantités prévues dans les recettes.</p>
    </Drawer>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="text-[11px] font-medium text-muted">{label}</p>
      <p className="mt-0.5 truncate text-sm font-bold tabular">{value}</p>
    </div>
  );
}
