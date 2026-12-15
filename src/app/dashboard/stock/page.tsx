"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Boxes, ClipboardCheck, History, Layers, Package, Pencil, Plus, Wallet } from "lucide-react";
import { Require } from "@/components/layout/require";
import { StockItemDrawer } from "@/components/stock/item-drawer";
import { StockItemModal } from "@/components/stock/item-modal";
import { MovementModal, type MoveKind } from "@/components/stock/movement-modal";
import { MovementRow, movementMeta } from "@/components/stock/movement-row";
import {
  ActionMenu, Badge, Button, Card, ChipGroup, DataTable, DishImage, EmptyState, IconButton, PageHeader, ProgressBar, SearchInput, StatCard, Tabs,
} from "@/components/ui";
import { dishCapacity, dishMargin, stockFill, stockLevel, stockLevelLabel, stockValue, unitLabel } from "@/lib/domain/stock";
import { useServio } from "@/lib/store/restaurant";
import type { MovementType, StockItem } from "@/lib/types";
import { cn, fcfa, longDate, num } from "@/lib/utils";

export default function StockPage() {
  return <Require perm="stock.manage"><Stock /></Require>;
}

function Stock() {
  const stock = useServio((s) => s.stock);
  const [tab, setTab] = useState<"items" | "moves" | "recipes">("items");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [level, setLevel] = useState<"all" | "alert">("all");
  const [editing, setEditing] = useState<StockItem | "new" | null>(null);
  const [moving, setMoving] = useState<{ item: StockItem; kind: MoveKind } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(stock.map((s) => s.category))].sort(), [stock]);
  const out = stock.filter((s) => stockLevel(s) === "rupture");
  const low = stock.filter((s) => stockLevel(s) === "bas");
  const list = stock
    .filter((s) => (cat === "all" || s.category === cat) && s.name.toLowerCase().includes(q.toLowerCase()) && (level === "all" || stockLevel(s) !== "ok"))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  const opened = stock.find((s) => s.id === openId);

  const move = (item: StockItem, kind: MoveKind) => setMoving({ item, kind });

  return (
    <div>
      <PageHeader
        title="Stock en portions"
        subtitle="Chaque vente déduit automatiquement les ingrédients prévus dans les recettes. Gérez vos entrées, sorties et inventaires."
        actions={<Button onClick={() => setEditing("new")}><Plus size={17} /> Nouvel article</Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-4">
        <StatCard icon={Package} label="Articles suivis" value={num(stock.length)} hint={`${categories.length} catégories`} />
        <StatCard icon={AlertTriangle} label="Stock bas" value={num(low.length)} tone={low.length ? "warn" : "default"} hint={low.length ? "à réapprovisionner" : "aucun"} />
        <StatCard icon={Boxes} label="En rupture" value={num(out.length)} tone={out.length ? "bad" : "default"} hint={out.length ? out.map((o) => o.name).slice(0, 2).join(", ") : "aucune"} />
        <StatCard tone="navy" icon={Wallet} label="Valeur du stock" value={fcfa(stockValue(stock))} hint="au coût d'achat" />
      </div>

      {(out.length > 0 || low.length > 0) && level === "all" && tab === "items" && (
        <button onClick={() => setLevel("alert")} className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-warn/25 bg-warn-50 px-4 py-3 text-left text-sm transition hover:border-warn/50">
          <AlertTriangle size={18} className="shrink-0 text-warn" />
          <span className="flex-1"><b className="text-ink">{out.length + low.length} article(s) à surveiller.</b> <span className="text-ink-2">Certains plats peuvent devenir indisponibles sur le menu client.</span></span>
          <span className="hidden font-semibold text-warn sm:inline">Afficher</span>
        </button>
      )}

      <Card className="mt-4 overflow-hidden">
        <div className="px-4 pt-2 sm:px-5">
          <Tabs value={tab} onChange={setTab} tabs={[
            { value: "items", label: "Articles", icon: <Boxes size={16} />, count: stock.length },
            { value: "moves", label: "Mouvements", icon: <History size={16} /> },
            { value: "recipes", label: "Composition des recettes", icon: <Layers size={16} /> },
          ]} />
        </div>

        {tab === "items" && (
          <>
            <div className="space-y-3 border-b border-line p-4 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <SearchInput value={q} onChange={setQ} placeholder="Rechercher un article…" className="sm:w-72" />
                <ChipGroup className="sm:ml-auto" value={level} onChange={setLevel} options={[{ value: "all", label: "Tous niveaux" }, { value: "alert", label: "En alerte", count: out.length + low.length }]} />
              </div>
              <ChipGroup value={cat} onChange={setCat} options={[{ value: "all", label: "Toutes les catégories" }, ...categories.map((c) => ({ value: c, label: c, count: stock.filter((s) => s.category === c).length }))]} />
            </div>
            <DataTable
              rows={list}
              rowKey={(s) => s.id}
              onRowClick={(s) => setOpenId(s.id)}
              empty={<EmptyState icon={<Boxes size={22} />} title={stock.length ? "Aucun article trouvé" : "Votre stock est vide"}
                text={stock.length ? "Modifiez la recherche ou les filtres." : "Ajoutez vos articles : portions de frites, canettes, kilos d'oignons…"}
                action={!stock.length && <Button onClick={() => setEditing("new")}><Plus size={16} /> Nouvel article</Button>} />}
              columns={[
                { key: "n", header: "Article", cell: (s) => <div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted">{s.category} · par {s.unit}</p></div> },
                { key: "q", header: "Disponible", cell: (s) => <Level item={s} /> },
                { key: "t", header: "Seuil", cell: (s) => <span className="text-muted tabular">{num(s.alertThreshold)}</span> },
                { key: "c", header: "Coût unit.", align: "right", cell: (s) => <span className="tabular">{fcfa(s.unitCost)}</span> },
                { key: "v", header: "Valeur", align: "right", cell: (s) => <span className="font-semibold tabular">{fcfa(s.unitCost * s.quantity)}</span> },
                {
                  key: "a", header: <span className="sr-only">Actions</span>, align: "right", cell: (s) => (
                    <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button size="sm" variant="secondary" onClick={() => move(s, "entree")}><ArrowDownLeft size={15} /> Entrée</Button>
                      <IconButton size="sm" label="Sortie" onClick={() => move(s, "sortie")}><ArrowUpRight size={16} /></IconButton>
                      <ActionMenu items={[
                        { label: "Inventaire", icon: <ClipboardCheck size={15} />, onClick: () => move(s, "inventaire") },
                        { label: "Modifier", icon: <Pencil size={15} />, onClick: () => setEditing(s) },
                        { label: "Historique", icon: <History size={15} />, onClick: () => setOpenId(s.id) },
                      ]} />
                    </div>
                  ),
                },
              ]}
              mobile={(s) => (
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{s.name}</p>
                    <p className="text-xs text-muted">{s.category} · {fcfa(s.unitCost)} / {s.unit}</p>
                    <div className="mt-2"><Level item={s} compact /></div>
                  </div>
                  <span onClick={(e) => { e.stopPropagation(); move(s, "entree"); }} role="button" aria-label={`Entrée de ${s.name}`}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-2 active:scale-95">
                    <Plus size={18} />
                  </span>
                </div>
              )}
            />
          </>
        )}
        {tab === "moves" && <MovementsTab />}
        {tab === "recipes" && <RecipesTab />}
      </Card>

      {editing && <StockItemModal key={editing === "new" ? "new" : editing.id} item={editing} categories={categories} onClose={() => setEditing(null)} />}
      {moving && <MovementModal key={moving.item.id + moving.kind} item={stock.find((s) => s.id === moving.item.id) ?? moving.item} kind={moving.kind} onClose={() => setMoving(null)} />}
      {opened && !moving && !editing && (
        <StockItemDrawer item={opened} onClose={() => setOpenId(null)} onMove={(k) => move(opened, k)} onEdit={() => setEditing(opened)} />
      )}
    </div>
  );
}

function Level({ item, compact }: { item: StockItem; compact?: boolean }) {
  const lvl = stockLevel(item);
  return (
    <div className="flex items-center gap-3">
      <span className={cn("min-w-14 font-display text-[15px] font-extrabold tabular", lvl === "rupture" && "text-bad", lvl === "bas" && "text-warn")}>
        {num(item.quantity)} <span className="text-xs font-semibold text-muted">{unitLabel(item.unit, item.quantity)}</span>
      </span>
      <ProgressBar className={compact ? "w-20" : "w-24"} value={stockFill(item)} tone={lvl === "ok" ? "ok" : lvl === "bas" ? "warn" : "bad"} />
      {lvl !== "ok" && <Badge size="sm" tone={lvl === "bas" ? "warn" : "bad"}>{stockLevelLabel[lvl]}</Badge>}
    </div>
  );
}

function MovementsTab() {
  const movements = useServio((s) => s.movements);
  const stock = useServio((s) => s.stock);
  const [type, setType] = useState<MovementType | "all">("all");
  const list = movements.filter((m) => type === "all" || m.type === type).slice(0, 150);
  const groups = useMemo(() => {
    const map = new Map<string, typeof list>();
    list.forEach((m) => { const k = new Date(m.createdAt).toDateString(); map.set(k, [...(map.get(k) ?? []), m]); });
    return [...map.entries()];
  }, [list]);

  return (
    <div>
      <div className="border-b border-line p-4 sm:px-5">
        <ChipGroup value={type} onChange={setType} options={[
          { value: "all", label: "Tous" },
          ...(Object.keys(movementMeta) as MovementType[]).map((t) => ({ value: t, label: movementMeta[t].label, count: movements.filter((m) => m.type === t).length })),
        ]} />
      </div>
      {groups.length === 0 ? <EmptyState icon={<History size={22} />} title="Aucun mouvement" text="Entrées, sorties, ventes et ajustements apparaîtront ici." /> : groups.map(([day, items]) => (
        <section key={day}>
          <h3 className="sticky top-0 bg-canvas/90 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted backdrop-blur">
            {new Date(day).toDateString() === new Date().toDateString() ? "Aujourd'hui" : longDate(new Date(day).toISOString())}
          </h3>
          <ul className="divide-y divide-line">
            {items.map((m) => {
              const item = stock.find((s) => s.id === m.stockItemId);
              return <MovementRow key={m.id} m={m} name={item?.name ?? "Article supprimé"} unit={item?.unit ?? ""} />;
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function RecipesTab() {
  const dishes = useServio((s) => s.dishes);
  const stock = useServio((s) => s.stock);
  return (
    <div className="grid gap-3 p-4 sm:p-5 md:grid-cols-2 2xl:grid-cols-3">
      {dishes.map((d) => {
        const cap = dishCapacity(d, stock);
        const { cost, rate } = dishMargin(d, stock);
        return (
          <div key={d.id} className="rounded-2xl border border-line p-4">
            <div className="flex items-center gap-3">
              <DishImage name={d.name} image={d.image} className="h-11 w-11" rounded="rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{d.name}</p>
                <p className="text-xs text-muted">Coût {fcfa(cost)} · marge {Math.round(rate)} %</p>
              </div>
              <Badge tone={cap === 0 ? "bad" : cap <= 5 ? "warn" : "ok"}>{cap === Infinity ? "Sans recette" : cap === 0 ? "Indisponible" : `${num(cap)} possibles`}</Badge>
            </div>
            {d.recipe.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
                {d.recipe.map((r) => {
                  const s = stock.find((x) => x.id === r.stockItemId);
                  if (!s) return null;
                  const short = s.quantity < r.quantity;
                  return (
                    <li key={r.stockItemId} className="flex items-center justify-between gap-2">
                      <span className={cn("truncate", short && "font-semibold text-bad")}>{s.name}</span>
                      <span className="shrink-0 text-muted tabular">{num(r.quantity)} {unitLabel(s.unit, r.quantity)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      <Link href="/dashboard/menu" className="grid min-h-28 place-items-center rounded-2xl border border-dashed border-line p-4 text-sm font-semibold text-muted transition hover:border-brand hover:text-brand-700">
        Modifier les recettes dans « Menu & recettes »
      </Link>
    </div>
  );
}
