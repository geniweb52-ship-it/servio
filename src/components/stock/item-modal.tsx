"use client";

import { useState } from "react";
import { Button, Field, Input, Modal, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { isDecimalUnit, STOCK_UNITS } from "@/lib/domain/stock";
import { saveStockItem } from "@/lib/services/stock";
import type { StockItem } from "@/lib/types";
import { cn, fcfa } from "@/lib/utils";

/** Création / modification d'un article de stock (unité libre). */
export function StockItemModal({ item, categories, onClose }: { item: StockItem | "new"; categories: string[]; onClose: () => void }) {
  const base = item === "new" ? null : item;
  const [form, setForm] = useState({
    name: base?.name ?? "",
    unit: base?.unit ?? "portion",
    category: base?.category ?? categories[0] ?? "Accompagnements",
    quantity: base?.quantity ?? 0,
    alertThreshold: base?.alertThreshold ?? 10,
    unitCost: base?.unitCost ?? 0,
  });
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const customUnit = !STOCK_UNITS.includes(form.unit as (typeof STOCK_UNITS)[number]);
  const decimals = isDecimalUnit(form.unit);
  const nameError = touched && !form.name.trim() ? "Donnez un nom à l'article." : undefined;

  const save = async () => {
    setTouched(true);
    if (!form.name.trim() || !form.unit.trim()) return;
    setBusy(true);
    try {
      await saveStockItem({ ...form, name: form.name.trim(), unit: form.unit.trim(), category: form.category.trim() || "Divers", id: base?.id });
      toast.success(base ? "Article mis à jour" : "Article ajouté au stock", { text: form.name });
      onClose();
    } catch (e) { toast.error("Enregistrement impossible", { text: errorMessage(e) }); } finally { setBusy(false); }
  };

  return (
    <Modal
      open onClose={onClose} size="lg"
      title={base ? "Modifier l'article" : "Nouvel article de stock"}
      description="Portion, pièce, canette, bouteille, sachet, kg, litre… vous choisissez l'unité."
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={save} loading={busy}>{base ? "Enregistrer" : "Ajouter l'article"}</Button></>}
    >
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom" required error={nameError} className="sm:col-span-2">
          <Input autoFocus value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Portion frites, Canette Coca, Oignons…" aria-invalid={!!nameError} />
        </Field>

        <div className="sm:col-span-2">
          <p className="mb-1.5 text-[13px] font-semibold text-ink-2">Unité</p>
          <div className="flex flex-wrap gap-1.5">
            {STOCK_UNITS.map((u) => (
              <button key={u} type="button" onClick={() => set("unit", u)}
                className={cn("h-9 rounded-full border px-3.5 text-[13px] font-semibold transition", form.unit === u ? "border-brand bg-brand-50 text-brand-700" : "border-line text-ink-2 hover:border-navy/30")}>
                {u}
              </button>
            ))}
            <input
              value={customUnit ? form.unit : ""} onChange={(e) => set("unit", e.target.value)} placeholder="Autre…"
              className={cn("h-9 w-28 rounded-full border px-3.5 text-[13px] font-semibold focus:outline-none", customUnit && form.unit ? "border-brand bg-brand-50 text-brand-700" : "border-line")}
            />
          </div>
        </div>

        <Field label="Catégorie">
          <Input list="stock-cats" value={form.category} onChange={(e) => set("category", e.target.value)} />
          <datalist id="stock-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        {!base ? (
          <Field label="Quantité initiale" hint={decimals ? "Décimales acceptées (ex. 2,5)" : undefined}>
            <Input type="number" min={0} step={decimals ? "any" : 1} inputMode="decimal" value={form.quantity} onChange={(e) => set("quantity", Number(e.target.value))} />
          </Field>
        ) : <div className="hidden sm:block" />}
        <Field label="Seuil d'alerte" hint="Vous êtes alerté quand le stock descend à ce niveau.">
          <Input type="number" min={0} step={decimals ? "any" : 1} inputMode="decimal" value={form.alertThreshold} onChange={(e) => set("alertThreshold", Number(e.target.value))} />
        </Field>
        <Field label={`Coût unitaire (F / ${form.unit || "unité"})`} hint={form.unitCost > 0 && form.quantity > 0 && !base ? `Valeur initiale : ${fcfa(form.unitCost * form.quantity)}` : "Sert au calcul des marges."}>
          <Input type="number" min={0} inputMode="numeric" value={form.unitCost} onChange={(e) => set("unitCost", Number(e.target.value))} />
        </Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
