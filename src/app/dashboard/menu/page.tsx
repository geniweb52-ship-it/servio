"use client";

import { useState } from "react";
import { Flame, FolderPlus, Pencil, Plus, UtensilsCrossed } from "lucide-react";
import { Require } from "@/components/layout/require";
import { DishDrawer } from "@/components/menu/dish-drawer";
import { Badge, Button, Card, ChipGroup, DishImage, EmptyState, Field, Input, Modal, PageHeader, SearchInput, Switch, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { dishCapacity, dishMargin } from "@/lib/domain/stock";
import { addCategory, toggleDish } from "@/lib/services/menu";
import { useServio } from "@/lib/store/restaurant";
import type { Dish } from "@/lib/types";
import { cn, fcfa, num } from "@/lib/utils";

export default function MenuPage() {
  return <Require perm="menu.manage"><Menu /></Require>;
}

function Menu() {
  const dishes = useServio((s) => s.dishes);
  const categories = useServio((s) => s.categories);
  const stock = useServio((s) => s.stock);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Dish | "new" | null>(null);
  const [catOpen, setCatOpen] = useState(false);

  const sorted = [...categories].sort((a, b) => a.position - b.position);
  const list = dishes.filter((d) => (cat === "all" || d.categoryId === cat) && d.name.toLowerCase().includes(q.toLowerCase()));
  const unavailable = dishes.filter((d) => d.active && dishCapacity(d, stock) === 0).length;

  const toggle = async (d: Dish) => {
    try { await toggleDish(d.id); toast.success(d.active ? `« ${d.name} » masqué du menu` : `« ${d.name} » visible sur le menu`); }
    catch (e) { toast.error("Modification impossible", { text: errorMessage(e) }); }
  };

  return (
    <div>
      <PageHeader
        title="Menu & recettes"
        subtitle="Chaque plat est composé d'articles du stock. Il s'affiche « Épuisé » chez le client dès qu'un ingrédient manque."
        actions={<>
          <Button variant="secondary" onClick={() => setCatOpen(true)}><FolderPlus size={16} /> Catégorie</Button>
          <Button onClick={() => setEditing("new")}><Plus size={17} /> Nouveau plat</Button>
        </>}
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <ChipGroup value={cat} onChange={setCat} options={[
          { value: "all", label: "Tout le menu", count: dishes.length },
          ...sorted.map((c) => ({ value: c.id, label: c.name, count: dishes.filter((d) => d.categoryId === c.id).length })),
        ]} />
        <SearchInput value={q} onChange={setQ} placeholder="Rechercher un plat…" className="lg:ml-auto lg:w-64" />
      </div>

      {unavailable > 0 && (
        <p className="mb-4 rounded-2xl border border-bad/20 bg-bad-50 px-4 py-3 text-sm text-bad">
          <b>{unavailable} plat{unavailable > 1 ? "s" : ""} indisponible{unavailable > 1 ? "s" : ""}</b> faute d'ingrédients. Réapprovisionnez le stock pour les remettre en vente.
        </p>
      )}

      {list.length === 0 ? (
        <Card><EmptyState icon={<UtensilsCrossed size={22} />} title="Aucun plat ici" text="Ajoutez un plat et choisissez les ingrédients qu'il consomme." action={<Button onClick={() => setEditing("new")}><Plus size={16} /> Nouveau plat</Button>} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map((d) => {
            const cap = dishCapacity(d, stock);
            const { rate } = dishMargin(d, stock);
            const missing = d.recipe.map((r) => stock.find((s) => s.id === r.stockItemId)).find((s, i) => s && s.quantity < d.recipe[i].quantity);
            return (
              <Card key={d.id} className={cn("group flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-pop", !d.active && "opacity-60")}>
                <button type="button" onClick={() => setEditing(d)} className="relative block text-left" aria-label={`Modifier ${d.name}`}>
                  <DishImage name={d.name} image={d.image} className="h-40 w-full" rounded="rounded-none" />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    {d.popular && <Badge tone="brand" className="bg-white/95 shadow-soft"><Flame size={12} /> Populaire</Badge>}
                    {!d.active && <Badge className="bg-white/95 shadow-soft">Masqué</Badge>}
                  </div>
                  <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl bg-white/95 text-ink opacity-0 shadow-soft transition group-hover:opacity-100 max-md:opacity-100"><Pencil size={15} /></span>
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-display font-bold leading-tight">{d.name}</p>
                    <p className="whitespace-nowrap font-display font-extrabold tabular">{fcfa(d.price)}</p>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[13px] text-muted">{d.description}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 mt-4">
                    <div className="min-w-0 text-xs">
                      {cap === 0 ? (
                        <span className="font-semibold text-bad">Épuisé · {missing?.name ?? "stock"}</span>
                      ) : (
                        <span className="text-muted"><b className={cn("tabular", cap <= 5 ? "text-warn" : "text-ink")}>{cap === Infinity ? "∞" : num(cap)}</b> réalisables · marge <b className="text-ink tabular">{Math.round(rate)} %</b></span>
                      )}
                    </div>
                    <Switch checked={d.active} onChange={() => toggle(d)} label={`Afficher ${d.name} sur le menu`} />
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

function CategoryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try { await addCategory(name.trim()); toast.success("Catégorie ajoutée", { text: name }); setName(""); onClose(); }
    catch (e) { toast.error("Ajout impossible", { text: errorMessage(e) }); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} size="sm" title="Nouvelle catégorie" icon={<FolderPlus size={20} />}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!name.trim()} loading={busy} onClick={save}>Ajouter</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Nom"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Desserts, Pizzas, Grillades…" /></Field>
      </form>
    </Modal>
  );
}
