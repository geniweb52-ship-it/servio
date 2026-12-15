"use client";

import { useRef, useState } from "react";
import { Flame, ImagePlus, Plus, Trash2 } from "lucide-react";
import { Button, confirm, DishImage, Drawer, Field, Input, Select, Stepper, Switch, Textarea, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { dishCapacity, dishCost, isDecimalUnit } from "@/lib/domain/stock";
import { deleteDish, saveDish } from "@/lib/services/menu";
import { useServio } from "@/lib/store/restaurant";
import type { Dish, RecipeLine } from "@/lib/types";
import { cn, fcfa, num } from "@/lib/utils";

/** Création / modification d'un plat et de sa recette (composition en stock). */
export function DishDrawer({ dish, defaultCat, onClose }: { dish: Dish | "new"; defaultCat?: string; onClose: () => void }) {
  const categories = useServio((s) => s.categories);
  const stock = useServio((s) => s.stock);
  const base = dish === "new" ? null : dish;
  const [form, setForm] = useState<Omit<Dish, "id">>({
    name: base?.name ?? "",
    description: base?.description ?? "",
    price: base?.price ?? 0,
    categoryId: base?.categoryId ?? defaultCat ?? categories[0]?.id ?? "",
    image: base?.image,
    recipe: base?.recipe ?? [],
    active: base?.active ?? true,
    popular: base?.popular ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setLine = (i: number, patch: Partial<RecipeLine>) => set("recipe", form.recipe.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const unused = stock.filter((s) => !form.recipe.some((r) => r.stockItemId === s.id));

  const cost = dishCost(form, stock);
  const margin = form.price - cost;
  const rate = form.price ? (margin / form.price) * 100 : 0;
  const capacity = dishCapacity({ ...form, id: "x" }, stock);
  const errors = { name: touched && !form.name.trim() ? "Le nom est obligatoire." : undefined, price: touched && form.price <= 0 ? "Indiquez un prix de vente." : undefined };

  const onFile = (f?: File) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const scale = Math.min(1, 720 / img.width);
        c.width = img.width * scale; c.height = img.height * scale;
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        set("image", c.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(f);
  };

  const save = async () => {
    setTouched(true);
    if (!form.name.trim() || form.price <= 0) return;
    setBusy(true);
    try {
      await saveDish({ ...form, name: form.name.trim(), id: base?.id });
      toast.success(base ? "Plat mis à jour" : "Plat ajouté au menu", { text: form.name });
      onClose();
    } catch (e) { toast.error("Enregistrement impossible", { text: errorMessage(e) }); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!base) return;
    const ok = await confirm({ title: `Supprimer « ${base.name} » ?`, text: "Le plat disparaîtra du menu client. Les commandes passées restent dans l'historique.", confirmLabel: "Supprimer le plat" });
    if (!ok) return;
    try { await deleteDish(base.id); toast.success("Plat supprimé"); onClose(); } catch (e) { toast.error("Suppression impossible", { text: errorMessage(e) }); }
  };

  return (
    <Drawer
      open onClose={onClose} width="lg"
      title={base ? "Modifier le plat" : "Nouveau plat"}
      description="Photo, prix, catégorie et composition de la recette."
      footer={<div className="flex w-full gap-2">
        {base && <Button variant="ghost" onClick={remove} aria-label="Supprimer" className="text-bad hover:bg-bad-50 hover:text-bad"><Trash2 size={16} /></Button>}
        <div className="flex-1" />
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button onClick={save} loading={busy}>{base ? "Enregistrer" : "Ajouter le plat"}</Button>
      </div>}
    >
      <div className="space-y-5">
        <button type="button" onClick={() => fileRef.current?.click()} className="group relative block w-full overflow-hidden rounded-2xl border border-dashed border-line transition hover:border-brand">
          {form.image ? (
            <DishImage name={form.name} image={form.image} className="h-48 w-full" rounded="rounded-none" />
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-2 bg-canvas text-muted transition group-hover:text-brand-700">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-surface shadow-card"><ImagePlus size={22} /></span>
              <span className="text-sm font-semibold">Ajouter une photo</span>
              <span className="text-xs">Une belle photo augmente les commandes</span>
            </div>
          )}
          {form.image && <span className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold shadow-soft">Changer la photo</span>}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />

        <Field label="Nom du plat" required error={errors.name}><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Cheeseburger" aria-invalid={!!errors.name} /></Field>
        <Field label="Description"><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Ce que le client verra sur le menu" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prix de vente (F)" required error={errors.price}><Input type="number" min={0} inputMode="numeric" value={form.price || ""} onChange={(e) => set("price", Number(e.target.value))} aria-invalid={!!errors.price} /></Field>
          <Field label="Catégorie">
            <Select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
        </div>

        <div className="divide-y divide-line rounded-2xl border border-line px-4">
          <label className="flex items-center justify-between gap-4 py-3.5">
            <span><span className="block text-sm font-semibold">Visible sur le menu</span><span className="block text-xs text-muted">Les clients peuvent le commander</span></span>
            <Switch checked={form.active} onChange={(v) => set("active", v)} />
          </label>
          <label className="flex items-center justify-between gap-4 py-3.5">
            <span><span className="flex items-center gap-1.5 text-sm font-semibold"><Flame size={14} className="text-brand" /> Mettre en avant</span><span className="block text-xs text-muted">Affiché dans « Les plus demandés »</span></span>
            <Switch checked={!!form.popular} onChange={(v) => set("popular", v)} />
          </label>
        </div>

        <div>
          <p className="font-display text-sm font-bold">Composition de la recette</p>
          <p className="mb-3 text-xs text-muted">Quantités déduites du stock à chaque vente de ce plat.</p>
          <div className="space-y-2">
            {form.recipe.map((line, i) => {
              const item = stock.find((s) => s.id === line.stockItemId);
              const dec = item ? isDecimalUnit(item.unit) : false;
              return (
                <div key={i} className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2">
                  <Select value={line.stockItemId} onChange={(e) => setLine(i, { stockItemId: e.target.value })} className="h-10 border-transparent bg-canvas">
                    {item && <option value={item.id}>{item.name}</option>}
                    {unused.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                  <Stepper size="sm" value={line.quantity} onChange={(v) => setLine(i, { quantity: v })} min={dec ? 0.01 : 1} step={dec ? 0.05 : 1} decimals={dec} />
                  <span className="hidden w-14 truncate text-xs text-muted sm:block">{item?.unit}</span>
                  <button type="button" onClick={() => set("recipe", form.recipe.filter((_, idx) => idx !== i))} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-bad-50 hover:text-bad" aria-label="Retirer l'ingrédient"><Trash2 size={15} /></button>
                </div>
              );
            })}
            {unused.length > 0 && (
              <button type="button" onClick={() => set("recipe", [...form.recipe, { stockItemId: unused[0].id, quantity: 1 }])}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line text-sm font-semibold text-ink-2 transition hover:border-brand hover:text-brand-700">
                <Plus size={16} /> Ajouter un ingrédient
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-navy p-4 text-center text-white">
            <div><p className="text-[11px] text-white/55">Coût de revient</p><p className="mt-0.5 font-bold tabular">{fcfa(cost)}</p></div>
            <div><p className="text-[11px] text-white/55">Marge</p><p className={cn("mt-0.5 font-bold tabular", margin < 0 ? "text-[#ff9aa8]" : "text-[#5be39a]")}>{fcfa(margin)} <span className="text-xs">({Math.round(rate)} %)</span></p></div>
            <div><p className="text-[11px] text-white/55">Réalisables</p><p className="mt-0.5 font-bold tabular">{capacity === Infinity ? "—" : num(capacity)}</p></div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
