"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Minus, Pencil, Plus, Search, Boxes, ShoppingCart, SlidersHorizontal, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, Select } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { stockLevel, useServio } from "@/lib/store";
import type { StockItem, StockMovement } from "@/lib/types";
import { clock, cn, fcfa, num } from "@/lib/utils";

const UNITS = ["portion", "pièce", "canette", "bouteille", "sachet", "kg", "litre"];

export default function StockPage() {
  const { stock, movements } = useServio();
  const [tab, setTab] = useState<"items" | "moves">("items");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [level, setLevel] = useState<"all" | "alert">("all");
  const [editing, setEditing] = useState<StockItem | null | "new">(null);
  const [moving, setMoving] = useState<{ item: StockItem; dir: 1 | -1 } | null>(null);

  const categories = useMemo(() => [...new Set(stock.map((s) => s.category))].sort(), [stock]);
  const list = stock
    .filter((s) => (cat === "all" || s.category === cat) && s.name.toLowerCase().includes(q.toLowerCase()) && (level === "all" || stockLevel(s) !== "ok"))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  const out = stock.filter((s) => stockLevel(s) === "rupture").length;
  const low = stock.filter((s) => stockLevel(s) === "bas").length;
  const value = stock.reduce((s, i) => s + i.quantity * i.unitCost, 0);

  return (
    <div className="animate-in">
      <PageHeader
        title="Stock"
        subtitle="Gérez vos portions : chaque vente déduit automatiquement les portions utilisées par le plat."
        actions={<Button onClick={() => setEditing("new")}><Plus size={16} /> Nouvelle portion</Button>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Mini label="Articles suivis" value={num(stock.length)} />
        <Mini label="Stock bas" value={num(low)} tone={low ? "warn" : undefined} onClick={() => { setLevel("alert"); setTab("items"); }} />
        <Mini label="En rupture" value={num(out)} tone={out ? "bad" : undefined} onClick={() => { setLevel("alert"); setTab("items"); }} />
        <Mini label="Valeur du stock" value={fcfa(value)} />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <div className="inline-flex rounded-xl border border-line bg-canvas p-1">
            {(["items", "moves"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={cn("h-8 rounded-lg px-3.5 text-sm font-medium transition", tab === t ? "bg-surface shadow-soft" : "text-muted hover:text-ink")}>
                {t === "items" ? "Portions" : "Mouvements"}
              </button>
            ))}
          </div>
          {tab === "items" && (
            <div className="flex flex-1 flex-wrap gap-2 md:justify-end">
              <div className="relative min-w-[200px] flex-1 md:max-w-xs">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <Input placeholder="Rechercher une portion…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
              </div>
              <Select value={cat} onChange={(e) => setCat(e.target.value)} className="w-auto">
                <option value="all">Toutes catégories</option>
                {categories.map((c) => <option key={c}>{c}</option>)}
              </Select>
              <Select value={level} onChange={(e) => setLevel(e.target.value as "all" | "alert")} className="w-auto">
                <option value="all">Tous niveaux</option>
                <option value="alert">En alerte</option>
              </Select>
            </div>
          )}
        </div>

        {tab === "items" ? (
          list.length === 0 ? (
            <EmptyState icon={<Boxes size={20} />} title="Aucune portion" text="Ajoutez vos portions (frites, fromage, canettes…) pour suivre votre stock." action={<Button onClick={() => setEditing("new")}><Plus size={16} /> Nouvelle portion</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="text-left text-xs text-muted">
                  <tr className="border-b border-line">
                    <th className="px-5 py-3 font-medium">Portion</th>
                    <th className="py-3 font-medium">En stock</th>
                    <th className="py-3 font-medium">Seuil d'alerte</th>
                    <th className="py-3 font-medium">Coût unitaire</th>
                    <th className="py-3 font-medium">Valeur</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.map((s) => {
                    const lvl = stockLevel(s);
                    const pct = Math.min(100, (s.quantity / Math.max(s.alertThreshold * 3, 1)) * 100);
                    return (
                      <tr key={s.id} className="group hover:bg-canvas">
                        <td className="px-5 py-3.5">
                          <p className="font-medium">{s.name}</p>
                          <p className="text-xs text-muted">{s.category} · par {s.unit}</p>
                        </td>
                        <td className="py-3.5">
                          <div className="flex items-center gap-3">
                            <span className={cn("w-10 font-semibold tabular", lvl === "rupture" && "text-bad", lvl === "bas" && "text-warn")}>{num(s.quantity)}</span>
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line-2">
                              <div className={cn("h-full rounded-full", lvl === "ok" ? "bg-ok" : lvl === "bas" ? "bg-warn" : "bg-bad")} style={{ width: `${pct}%` }} />
                            </div>
                            {lvl !== "ok" && <Badge tone={lvl === "bas" ? "warn" : "bad"}>{lvl === "bas" ? "Bas" : "Rupture"}</Badge>}
                          </div>
                        </td>
                        <td className="py-3.5 text-muted tabular">{s.alertThreshold}</td>
                        <td className="py-3.5 tabular">{fcfa(s.unitCost)}</td>
                        <td className="py-3.5 tabular">{fcfa(s.unitCost * s.quantity)}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" variant="secondary" onClick={() => setMoving({ item: s, dir: 1 })}><Plus size={14} /> Entrée</Button>
                            <Button size="sm" variant="secondary" onClick={() => setMoving({ item: s, dir: -1 })} aria-label="Sortie"><Minus size={14} /></Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditing(s)} aria-label="Modifier"><Pencil size={14} /></Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <MovementList movements={movements} stock={stock} />
        )}
      </Card>

      <StockItemModal key={editing === "new" ? "new" : editing?.id} item={editing} categories={categories} onClose={() => setEditing(null)} />
      {moving && <MoveModal key={moving.item.id + moving.dir} {...moving} onClose={() => setMoving(null)} />}
    </div>
  );
}

function Mini({ label, value, tone, onClick }: { label: string; value: string; tone?: "warn" | "bad"; onClick?: () => void }) {
  return (
    <button onClick={onClick} disabled={!onClick} className="rounded-2xl border border-line bg-surface p-4 text-left shadow-soft transition enabled:hover:border-ink/20 disabled:cursor-default">
      <p className="text-xs text-muted">{label}</p>
      <p className={cn("mt-1 text-xl font-semibold tracking-tight tabular", tone === "warn" && "text-warn", tone === "bad" && "text-bad")}>{value}</p>
    </button>
  );
}

function MovementList({ movements, stock }: { movements: StockMovement[]; stock: StockItem[] }) {
  if (movements.length === 0) return <EmptyState icon={<SlidersHorizontal size={20} />} title="Aucun mouvement" text="Les entrées, sorties et ventes s'afficheront ici." />;
  const meta = {
    entree: { label: "Entrée", icon: ArrowDownLeft, cls: "bg-ok-50 text-ok" },
    sortie: { label: "Sortie", icon: ArrowUpRight, cls: "bg-bad-50 text-bad" },
    vente: { label: "Vente", icon: ShoppingCart, cls: "bg-brand-50 text-brand" },
    ajustement: { label: "Ajustement", icon: SlidersHorizontal, cls: "bg-info-50 text-info" },
  };
  return (
    <ul className="divide-y divide-line">
      {movements.slice(0, 80).map((m) => {
        const item = stock.find((s) => s.id === m.stockItemId);
        const M = meta[m.type];
        return (
          <li key={m.id} className="flex items-center gap-3 px-5 py-3">
            <span className={cn("grid h-9 w-9 place-items-center rounded-xl", M.cls)}><M.icon size={16} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item?.name ?? "Portion supprimée"}</p>
              <p className="text-xs text-muted">{M.label}{m.orderNumber ? ` · commande #${m.orderNumber}` : ""}{m.reason ? ` · ${m.reason}` : ""}</p>
            </div>
            <div className="text-right">
              <p className={cn("text-sm font-semibold tabular", m.quantity > 0 ? "text-ok" : "text-ink")}>{m.quantity > 0 ? "+" : ""}{m.quantity}</p>
              <p className="text-xs text-muted tabular">{new Date(m.createdAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })} · {clock(m.createdAt)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MoveModal({ item, dir, onClose }: { item: StockItem; dir: 1 | -1; onClose: () => void }) {
  const moveStock = useServio((s) => s.moveStock);
  const [qty, setQty] = useState(dir > 0 ? 10 : 1);
  const [reason, setReason] = useState(dir > 0 ? "Achat fournisseur" : "Perte / casse");
  const after = Math.max(0, item.quantity + dir * qty);
  const reasons = dir > 0 ? ["Achat fournisseur", "Production maison", "Retour", "Correction inventaire"] : ["Perte / casse", "Périmé", "Repas du personnel", "Correction inventaire"];

  return (
    <Modal
      open onClose={onClose} size="sm"
      title={dir > 0 ? "Entrée de stock" : "Sortie de stock"}
      description={item.name}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button variant={dir > 0 ? "primary" : "dark"} disabled={qty <= 0} onClick={() => { moveStock(item.id, dir * qty, reason === "Correction inventaire" ? "ajustement" : dir > 0 ? "entree" : "sortie", reason); onClose(); }}>
          Valider
        </Button>
      </>}
    >
      <div className="flex items-center justify-center gap-3 py-2">
        <button onClick={() => setQty((q) => Math.max(0, q - 1))} className="grid h-12 w-12 place-items-center rounded-2xl border border-line hover:bg-line-2"><Minus size={18} /></button>
        <input type="number" min={0} value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value)))} className="h-16 w-28 rounded-2xl border border-line text-center text-3xl font-semibold tabular focus:border-brand focus:outline-none" />
        <button onClick={() => setQty((q) => q + 1)} className="grid h-12 w-12 place-items-center rounded-2xl border border-line hover:bg-line-2"><Plus size={18} /></button>
      </div>
      <p className="mb-4 text-center text-sm text-muted">
        {item.quantity} → <b className="text-ink tabular">{after}</b> {item.unit}{after > 1 ? "s" : ""}
      </p>
      <Field label="Motif">
        <div className="flex flex-wrap gap-1.5">
          {reasons.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} className={cn("h-8 rounded-full border px-3 text-[13px] transition", reason === r ? "border-ink bg-ink text-white" : "border-line hover:border-ink/30")}>{r}</button>
          ))}
        </div>
      </Field>
    </Modal>
  );
}

function StockItemModal({ item, categories, onClose }: { item: StockItem | null | "new"; categories: string[]; onClose: () => void }) {
  const upsert = useServio((s) => s.upsertStockItem);
  const remove = useServio((s) => s.deleteStockItem);
  const isNew = item === "new";
  const base = isNew || !item ? null : item;
  const [form, setForm] = useState({
    name: base?.name ?? "",
    unit: base?.unit ?? "portion",
    category: base?.category ?? categories[0] ?? "Accompagnements",
    quantity: base?.quantity ?? 0,
    alertThreshold: base?.alertThreshold ?? 10,
    unitCost: base?.unitCost ?? 0,
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  if (!item) return null;

  const save = () => { upsert({ ...form, id: base?.id }); onClose(); };

  return (
    <Modal
      open onClose={onClose}
      title={isNew ? "Nouvelle portion" : "Modifier la portion"}
      description="Ex. « Portion frites », « Portion fromage », « Canette Coca »."
      footer={<>
        {!isNew && base && <Button variant="danger" className="mr-auto" onClick={() => { if (confirm(`Supprimer « ${base.name} » ?`)) { remove(base.id); onClose(); } }}><Trash2 size={15} /> Supprimer</Button>}
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button onClick={save} disabled={!form.name.trim()}>{isNew ? "Ajouter" : "Enregistrer"}</Button>
      </>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom" className="sm:col-span-2"><Input autoFocus value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Portion frites" /></Field>
        <Field label="Unité">
          <Select value={form.unit} onChange={(e) => set("unit", e.target.value)}>
            {UNITS.map((u) => <option key={u}>{u}</option>)}
          </Select>
        </Field>
        <Field label="Catégorie">
          <Input list="stock-cats" value={form.category} onChange={(e) => set("category", e.target.value)} />
          <datalist id="stock-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        {isNew && <Field label="Quantité initiale"><Input type="number" min={0} value={form.quantity} onChange={(e) => set("quantity", Number(e.target.value))} /></Field>}
        <Field label="Seuil d'alerte" hint="Alerte quand le stock descend à ce niveau."><Input type="number" min={0} value={form.alertThreshold} onChange={(e) => set("alertThreshold", Number(e.target.value))} /></Field>
        <Field label={`Coût d'achat par ${form.unit} (F)`} hint="Sert à calculer la marge des plats."><Input type="number" min={0} value={form.unitCost} onChange={(e) => set("unitCost", Number(e.target.value))} /></Field>
      </div>
    </Modal>
  );
}
