"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, ClipboardCheck } from "lucide-react";
import { Button, Field, Input, Modal, Segmented, Stepper, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { isDecimalUnit, round3, unitLabel } from "@/lib/domain/stock";
import { countStock, moveStock } from "@/lib/services/stock";
import type { StockItem } from "@/lib/types";
import { cn, num } from "@/lib/utils";

export type MoveKind = "entree" | "sortie" | "inventaire";

const REASONS: Record<MoveKind, string[]> = {
  entree: ["Achat fournisseur", "Marché", "Production maison", "Retour"],
  sortie: ["Perte / casse", "Périmé", "Repas du personnel", "Offert"],
  inventaire: ["Inventaire", "Erreur de saisie", "Comptage de fin de service"],
};

/** Entrée, sortie ou inventaire (ajustement) d'un article. */
export function MovementModal({ item, kind: initialKind, onClose }: { item: StockItem; kind: MoveKind; onClose: () => void }) {
  const decimals = isDecimalUnit(item.unit);
  const [kind, setKind] = useState<MoveKind>(initialKind);
  const [qty, setQty] = useState(initialKind === "inventaire" ? item.quantity : initialKind === "entree" ? (decimals ? 5 : 10) : 1);
  const [reason, setReason] = useState(REASONS[initialKind][0]);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);

  const switchKind = (k: MoveKind) => {
    setKind(k);
    setReason(REASONS[k][0]);
    setQty(k === "inventaire" ? item.quantity : k === "entree" ? (decimals ? 5 : 10) : 1);
  };

  const after = kind === "inventaire" ? qty : Math.max(0, round3(item.quantity + (kind === "entree" ? qty : -qty)));
  const diff = round3(after - item.quantity);
  const finalReason = custom.trim() || reason;
  const disabled = kind === "inventaire" ? diff === 0 : qty <= 0 || (kind === "sortie" && qty > item.quantity);

  const save = async () => {
    setBusy(true);
    try {
      if (kind === "inventaire") await countStock(item.id, qty, finalReason);
      else await moveStock(item.id, kind, qty, finalReason);
      toast.success(kind === "entree" ? "Entrée enregistrée" : kind === "sortie" ? "Sortie enregistrée" : "Inventaire enregistré", {
        text: `${item.name} : ${num(after)} ${unitLabel(item.unit, after)}`,
      });
      onClose();
    } catch (e) {
      toast.error("Mouvement non enregistré", { text: errorMessage(e) });
    } finally { setBusy(false); }
  };

  const Icon = kind === "entree" ? ArrowDownLeft : kind === "sortie" ? ArrowUpRight : ClipboardCheck;

  return (
    <Modal
      open onClose={onClose} size="md"
      icon={<Icon size={20} />}
      title="Mouvement de stock"
      description={item.name}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button onClick={save} loading={busy} disabled={disabled} variant={kind === "sortie" ? "navy" : "primary"}>
          {kind === "entree" ? "Ajouter au stock" : kind === "sortie" ? "Retirer du stock" : "Valider l'inventaire"}
        </Button>
      </>}
    >
      <Segmented full value={kind} onChange={switchKind} options={[
        { value: "entree", label: "Entrée" }, { value: "sortie", label: "Sortie" }, { value: "inventaire", label: "Inventaire" },
      ]} />

      <div className="mt-6 flex flex-col items-center">
        <p className="mb-2 text-[13px] font-semibold text-ink-2">
          {kind === "inventaire" ? `Quantité comptée (${item.unit})` : `Quantité (${item.unit})`}
        </p>
        <Stepper size="lg" value={qty} onChange={setQty} decimals={decimals} step={decimals ? 0.5 : 1} min={0} />
      </div>

      <div className="mt-5 flex items-center justify-center gap-3 rounded-2xl bg-canvas px-4 py-3.5">
        <div className="text-center"><p className="text-[11px] font-medium text-muted">Actuel</p><p className="font-display text-lg font-bold tabular">{num(item.quantity)}</p></div>
        <ArrowRight size={18} className="text-subtle" />
        <div className="text-center"><p className="text-[11px] font-medium text-muted">Après</p>
          <p className={cn("font-display text-lg font-extrabold tabular", after <= 0 ? "text-bad" : after <= item.alertThreshold ? "text-warn" : "text-ok")}>{num(after)}</p>
        </div>
        <span className={cn("ml-2 rounded-full px-2 py-0.5 text-xs font-bold tabular", diff > 0 ? "bg-ok-50 text-ok" : diff < 0 ? "bg-bad-50 text-bad" : "bg-line text-muted")}>
          {diff > 0 ? "+" : ""}{num(diff)} {item.unit}
        </span>
      </div>
      {kind === "sortie" && qty > item.quantity && <p className="mt-2 text-center text-xs font-medium text-bad">Impossible de retirer plus que le stock disponible.</p>}

      <Field label="Motif" className="mt-5">
        <div className="flex flex-wrap gap-1.5">
          {REASONS[kind].map((r) => (
            <button key={r} type="button" onClick={() => { setReason(r); setCustom(""); }}
              className={cn("h-9 rounded-full border px-3.5 text-[13px] font-medium transition", reason === r && !custom ? "border-navy bg-navy text-white" : "border-line hover:border-navy/30")}>
              {r}
            </button>
          ))}
        </div>
      </Field>
      <Input className="mt-2" placeholder="Autre motif (facultatif)" value={custom} onChange={(e) => setCustom(e.target.value)} />
    </Modal>
  );
}
