"use client";

import { useRef, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2, UtensilsCrossed, Flame, Minus } from "lucide-react";
import { Badge, Button, Card, DishImage, Drawer, EmptyState, Field, Input, Modal, Select, Switch, Textarea } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { dishCapacity, dishCost, useServio } from "@/lib/store";
import type { Dish, RecipeLine } from "@/lib/types";
import { cn, fcfa } from "@/lib/utils";

export default function MenuPage() {
  const { dishes, categories, stock, toggleDish } = useServio();
  const [cat, setCat] = useState("all");
  const [editing, setEditing] = useState<Dish | "new" | null>(null);
  const [catOpen, setCatOpen] = useState(false);

  const sorted = [...categories].sort((a, b) => a.position - b.position);
  const list = dishes.filter((d) => cat === "all" || d.categoryId === cat);

  return (
    <div className="animate-in">
      <PageHeader
        title="Menu"
        subtitle="Composez chaque plat avec vos portions. Un plat se masque tout seul sur le mini-site quand une portion manque."
        actions={<>
          <Button variant="secondary" onClick={() => setCatOpen(true)}><Plus size={16} /> Catégorie</Button>
          <Button onClick={() => setEditing("new")}><Plus size={16} /> Nouveau plat</Button>
        </>}
      />

      <div className="no-scrollbar -mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Chip active={cat === "all"} onClick={() => setCat("all")}>Tout <span className="opacity-60">{dishes.length}</span></Chip>
        {sorted.map((c) => (
          <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
            {c.name} <span className="opacity-60">{dishes.filter((d) => d.categoryId === c.id).length}</span>
          </Chip>
        ))}
      </div>

      {list.length === 0 ? (
        <Card><EmptyState icon={<UtensilsCrossed size={20} />} title="Aucun plat ici" text="Ajoutez votre premier plat et choisissez les portions qu'il utilise." action={<Button onClick={() => setEditing("new")}><Plus size={16} /> Nouveau plat</Button>} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map((d) => {
            const cap = dishCapacity(d, stock);
            const cost = dishCost(d, stock);
            const margin = d.price ? Math.round(((d.price - cost) / d.price) * 100) : 0;
            const missing = d.recipe.map((r) => stock.find((s) => s.id === r.stockItemId)).filter((s, i) => s && s.quantity < d.recipe[i].quantity);
            return (
              <Card key={d.id} className={cn("group flex flex-col overflow-hidden transition hover:shadow-pop", !d.active && "opacity-60")}>
                <div className="relative">
                  <DishImage name={d.name} image={d.image} className="h-36 w-full" rounded="rounded-none" />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    {d.popular && <Badge tone="brand" className="bg-white/95 shadow-soft"><Flame size={12} /> Populaire</Badge>}
                  </div>
                  <button onClick={() => setEditing(d)} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-white/95 text-ink opacity-0 shadow-soft transition group-hover:opacity-100" aria-label="Modifier"><Pencil size={14} /></button>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold leading-tight">{d.name}</p>
                    <p className="font-semibold tabular whitespace-nowrap">{fcfa(d.price)}</p>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[13px] text-muted">{d.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {d.recipe.map((r) => {
                      const s = stock.find((x) => x.id === r.stockItemId);
                      return s ? <span key={r.stockItemId} className="rounded-md bg-line-2 px-1.5 py-0.5 text-[11px] text-ink-2">{r.quantity > 1 && `${r.quantity}× `}{s.name}</span> : null;
                    })}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-line pt-3 mt-4">
                    <div className="text-xs">
                      {cap === 0 ? (
                        <span className="font-medium text-bad">Indisponible · {missing[0]?.name ?? "stock"}</span>
                      ) : (
                        <span className="text-muted"><b className={cn("tabular", cap <= 5 ? "text-warn" : "text-ink")}>{cap === Infinity ? "∞" : cap}</b> réalisables · marge <b className="text-ink tabular">{margin}%</b></span>
                      )}
                    </div>
                    <Switch checked={d.active} onChange={() => toggleDish(d.id)} label="Afficher sur le menu" />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {editing && <DishDrawer key={editing === "new" ? "new" : editing.id} dish={editing} defaultCat={cat === "all" ? sorted[0]?.id : cat} onClose={() => setEditing(null)} />}
      <CategoryModal open={catOpen} onClose={() => setCatOpen(false)} />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn("flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition", active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-ink/30")}>
      {children}
    </button>
  );
}

function CategoryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useServio((s) => s.addCategory);
  const [name, setName] = useState("");
  return (
    <Modal open={open} onClose={onClose} size="sm" title="Nouvelle catégorie" footer={<>
      <Button variant="secondary" onClick={onClose}>Annuler</Button>
      <Button disabled={!name.trim()} onClick={() => { add(name.trim()); setName(""); onClose(); }}>Ajouter</Button>
    </>}>
      <Field label="Nom"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Desserts, Pizzas…" /></Field>
    </Modal>
  );
}

function DishDrawer({ dish, defaultCat, onClose }: { dish: Dish | "new"; defaultCat?: string; onClose: () => void }) {
  const { categories, stock, upsertDish, deleteDish } = useServio();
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
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setLine = (i: number, patch: Partial<RecipeLine>) => set("recipe", form.recipe.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const unused = stock.filter((s) => !form.recipe.some((r) => r.stockItemId === s.id));

  const cost = dishCost({ ...form, id: "x" }, stock);
  const margin = form.price - cost;

  const onFile = (f?: File) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      // Redimensionne l'image pour garder le stockage léger
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const scale = Math.min(1, 640 / img.width);
        c.width = img.width * scale; c.height = img.height * scale;
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        set("image", c.toDataURL("image/jpeg", 0.78));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(f);
  };

  return (
    <Drawer
      open onClose={onClose}
      title={base ? "Modifier le plat" : "Nouveau plat"}
      footer={<>
        {base && <Button variant="danger" onClick={() => { if (confirm(`Supprimer « ${base.name} » ?`)) { deleteDish(base.id); onClose(); } }} aria-label="Supprimer"><Trash2 size={15} /></Button>}
        <Button variant="secondary" className="ml-auto" onClick={onClose}>Annuler</Button>
        <Button disabled={!form.name.trim() || form.price <= 0} onClick={() => { upsertDish({ ...form, id: base?.id }); onClose(); }}>{base ? "Enregistrer" : "Ajouter le plat"}</Button>
      </>}
    >
      <div className="space-y-5">
        <button type="button" onClick={() => fileRef.current?.click()} className="group relative block w-full overflow-hidden rounded-2xl border border-dashed border-line">
          {form.image ? (
            <DishImage name={form.name} image={form.image} className="h-44 w-full" rounded="rounded-none" />
          ) : (
            <div className="flex h-44 flex-col items-center justify-center gap-2 bg-canvas text-muted">
              <ImagePlus size={22} />
              <span className="text-sm">Ajouter une photo</span>
            </div>
          )}
          {form.image && <span className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-medium shadow-soft">Changer</span>}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />

        <Field label="Nom du plat"><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Cheeseburger" /></Field>
        <Field label="Description"><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Ce que le client verra sur le menu" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prix de vente (F)"><Input type="number" min={0} value={form.price || ""} onChange={(e) => set("price", Number(e.target.value))} /></Field>
          <Field label="Catégorie">
            <Select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-line px-3.5 py-3">
          <div><p className="text-sm font-medium">Afficher sur le menu</p><p className="text-xs text-muted">Visible par les clients</p></div>
          <Switch checked={form.active} onChange={(v) => set("active", v)} />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-line px-3.5 py-3">
          <div><p className="text-sm font-medium">Mettre en avant</p><p className="text-xs text-muted">Badge « Populaire » sur le mini-site</p></div>
          <Switch checked={!!form.popular} onChange={(v) => set("popular", v)} />
        </div>

        <div>
          <div className="mb-2 flex items-end justify-between">
            <div>
              <p className="text-sm font-semibold">Composition</p>
              <p className="text-xs text-muted">Portions déduites du stock à chaque vente</p>
            </div>
          </div>
          <div className="space-y-2">
            {form.recipe.map((line, i) => {
              const item = stock.find((s) => s.id === line.stockItemId);
              return (
                <div key={i} className="flex items-center gap-2 rounded-xl border border-line p-2">
                  <Select value={line.stockItemId} onChange={(e) => setLine(i, { stockItemId: e.target.value })} className="h-9 flex-1 border-0 bg-canvas">
                    {item && <option value={item.id}>{item.name}</option>}
                    {unused.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                  <div className="flex items-center rounded-lg border border-line">
                    <button onClick={() => setLine(i, { quantity: Math.max(1, line.quantity - 1) })} className="grid h-8 w-8 place-items-center text-muted hover:text-ink"><Minus size={14} /></button>
                    <span className="w-6 text-center text-sm font-semibold tabular">{line.quantity}</span>
                    <button onClick={() => setLine(i, { quantity: line.quantity + 1 })} className="grid h-8 w-8 place-items-center text-muted hover:text-ink"><Plus size={14} /></button>
                  </div>
                  <button onClick={() => set("recipe", form.recipe.filter((_, idx) => idx !== i))} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-bad-50 hover:text-bad" aria-label="Retirer"><Trash2 size={14} /></button>
                </div>
              );
            })}
            {unused.length > 0 && (
              <button
                onClick={() => set("recipe", [...form.recipe, { stockItemId: unused[0].id, quantity: 1 }])}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line text-sm font-medium text-ink-2 transition hover:border-brand hover:text-brand"
              >
                <Plus size={15} /> Ajouter une portion
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-canvas p-3 text-center">
            <div><p className="text-[11px] text-muted">Coût de revient</p><p className="text-sm font-semibold tabular">{fcfa(cost)}</p></div>
            <div><p className="text-[11px] text-muted">Prix de vente</p><p className="text-sm font-semibold tabular">{fcfa(form.price)}</p></div>
            <div><p className="text-[11px] text-muted">Marge</p><p className={cn("text-sm font-semibold tabular", margin < 0 ? "text-bad" : "text-ok")}>{fcfa(margin)}</p></div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
