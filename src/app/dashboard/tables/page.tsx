"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, Download, ExternalLink, Globe, MessageCircle, Pencil, Plus, Printer, QrCode, Trash2, Users } from "lucide-react";
import { Require } from "@/components/layout/require";
import { Badge, Button, Card, confirm, EmptyState, Field, IconButton, Input, Modal, PageHeader, Segmented, Stepper, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { isActive } from "@/lib/domain/orders";
import { downloadTableCard, useOrigin, useQR } from "@/lib/qr";
import { deleteTable, saveTable } from "@/lib/services/menu";
import { useServio } from "@/lib/store/restaurant";
import type { Order, Table } from "@/lib/types";
import { cn, fcfa } from "@/lib/utils";

export default function TablesPage() {
  return <Require perm="tables.manage"><Tables /></Require>;
}

function Tables() {
  const tables = useServio((s) => s.tables);
  const restaurant = useServio((s) => s.restaurant);
  const orders = useServio((s) => s.orders);
  const origin = useOrigin();
  const [editing, setEditing] = useState<Table | "new" | null>(null);
  const [view, setView] = useState<"plan" | "qr">("plan");
  const zones = [...new Set(tables.map((t) => t.zone))];
  const activeByTable = (id: string) => orders.filter((o) => o.tableId === id && isActive(o));
  const busy = tables.filter((t) => activeByTable(t.id).length > 0).length;

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title="Tables & QR codes"
          subtitle="Chaque table a son QR code : le client scanne, commande sans compte, et la commande arrive avec le numéro de table."
          actions={<>
            <Button variant="secondary" onClick={() => window.print()} disabled={!tables.length}><Printer size={16} /> Imprimer les QR</Button>
            <Button onClick={() => setEditing("new")}><Plus size={17} /> Nouvelle table</Button>
          </>}
        />

        <RemoteLinkCard url={`${origin}/r/${restaurant.slug}`} />

        <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ok" /> Libres <b className="tabular">{tables.length - busy}</b></span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand" /> Occupées <b className="tabular">{busy}</b></span>
          </div>
          <Segmented size="sm" value={view} onChange={setView} options={[{ value: "plan", label: "Plan de salle" }, { value: "qr", label: "QR codes" }]} />
        </div>

        {tables.length === 0 ? (
          <Card><EmptyState icon={<QrCode size={22} />} title="Aucune table" text="Créez vos tables pour générer leurs QR codes." action={<Button onClick={() => setEditing("new")}><Plus size={16} /> Nouvelle table</Button>} /></Card>
        ) : zones.map((zone) => (
          <section key={zone} className="mb-8">
            <h2 className="mb-3 font-display text-sm font-bold text-ink-2">{zone} <span className="font-sans font-normal text-muted">· {tables.filter((t) => t.zone === zone).length} tables</span></h2>
            {view === "plan" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                {tables.filter((t) => t.zone === zone).map((t) => <PlanTile key={t.id} table={t} active={activeByTable(t.id)} onEdit={() => setEditing(t)} />)}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {tables.filter((t) => t.zone === zone).map((t) => (
                  <QrCard key={t.id} table={t} url={`${origin}/r/${restaurant.slug}/t/${t.id}`} busy={activeByTable(t.id).length} onEdit={() => setEditing(t)} />
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      <PrintSheet origin={origin} />
      {editing && <TableModal key={editing === "new" ? "new" : editing.id} table={editing} zones={zones} onClose={() => setEditing(null)} />}
    </div>
  );
}

function PlanTile({ table, active, onEdit }: { table: Table; active: Order[]; onEdit: () => void }) {
  const occupied = active.length > 0;
  const total = active.reduce((s, o) => s + o.total, 0);
  return (
    <button onClick={onEdit} className={cn(
      "group relative flex aspect-[5/4] flex-col justify-between rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-card",
      occupied ? "border-brand/40 bg-brand-50" : "border-ok/25 bg-ok-50/60",
    )}>
      <div className="flex items-start justify-between">
        <p className="font-display text-lg font-extrabold">{table.name.replace(/^Table /, "T")}</p>
        <span className="flex items-center gap-1 text-xs text-muted"><Users size={12} />{table.seats}</span>
      </div>
      <div>
        <p className={cn("text-sm font-bold", occupied ? "text-brand-700" : "text-ok")}>{occupied ? "Occupée" : "Libre"}</p>
        <p className="truncate text-xs text-muted">{occupied ? `${active.length} commande(s) · ${fcfa(total)}` : table.name}</p>
      </div>
      <Pencil size={14} className="absolute bottom-4 right-4 text-muted opacity-0 transition group-hover:opacity-100" />
    </button>
  );
}

function RemoteLinkCard({ url }: { url: string }) {
  const restaurant = useServio((s) => s.restaurant);
  const qr = useQR(url);
  const [copied, setCopied] = useState(false);
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="grid h-28 w-28 shrink-0 place-items-center rounded-2xl border border-line bg-white p-2 shadow-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt="QR code du mini-site" className="h-full w-full" /> : <div className="skeleton h-full w-full" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Globe size={17} className="text-brand" />
            <p className="font-display font-bold">Mini-site de commande à distance</p>
            <Badge tone={restaurant.isOpen ? "ok" : "neutral"} dot>{restaurant.isOpen ? "En ligne" : "Fermé"}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">À partager sur WhatsApp, Instagram ou Facebook. Vos clients commandent à emporter{restaurant.acceptsDelivery ? " ou en livraison" : ""}, et paient à la réception.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="max-w-full truncate rounded-xl bg-canvas px-3 py-2 text-[13px] text-ink-2">{url}</code>
            <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); toast.success("Lien copié"); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copié" : "Copier"}
            </Button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Commandez chez ${restaurant.name} en ligne 👉 ${url}`)}`} target="_blank" rel="noreferrer">
              <Button size="sm" variant="secondary"><MessageCircle size={14} /> WhatsApp</Button>
            </a>
            <Link href={url} target="_blank"><Button size="sm" variant="ghost"><ExternalLink size={14} /> Ouvrir</Button></Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

function QrCard({ table, url, busy, onEdit }: { table: Table; url: string; busy: number; onEdit: () => void }) {
  const restaurant = useServio((s) => s.restaurant);
  const qr = useQR(url);
  return (
    <Card className="p-4 transition hover:shadow-pop">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display font-bold">{table.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted"><Users size={12} /> {table.seats} places</p>
        </div>
        {busy > 0 ? <Badge tone="brand" dot>{busy} en cours</Badge> : <Badge tone="ok">Libre</Badge>}
      </div>
      <div className="mx-auto my-4 aspect-square w-40 rounded-2xl border border-line bg-white p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt={`QR code ${table.name}`} className="h-full w-full" /> : <div className="skeleton h-full w-full rounded-lg" />}
      </div>
      <div className="flex gap-1.5">
        <Button size="sm" variant="navy" className="flex-1" onClick={() => downloadTableCard({ url, restaurant: restaurant.name, label: table.name, color: "#10264f", filename: `qr-${table.name.toLowerCase().replace(/\s+/g, "-")}.png` })}>
          <Download size={14} /> Télécharger
        </Button>
        <Link href={url} target="_blank"><IconButton size="sm" label="Tester le menu de la table" className="h-9 w-9 border border-line"><ExternalLink size={15} /></IconButton></Link>
        <IconButton size="sm" label="Modifier la table" onClick={onEdit} className="h-9 w-9 border border-line"><Pencil size={15} /></IconButton>
      </div>
    </Card>
  );
}

/** Planche d'impression (Ctrl+P). */
function PrintSheet({ origin }: { origin: string }) {
  const tables = useServio((s) => s.tables);
  const slug = useServio((s) => s.restaurant.slug);
  return (
    <div className="hidden print:grid print:grid-cols-2 print:gap-6">
      {tables.map((t) => <PrintCard key={t.id} table={t} url={`${origin}/r/${slug}/t/${t.id}`} />)}
    </div>
  );
}
function PrintCard({ table, url }: { table: Table; url: string }) {
  const name = useServio((s) => s.restaurant.name);
  const qr = useQR(url);
  const exact = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as const;
  return (
    <div className="break-inside-avoid overflow-hidden rounded-2xl border border-line text-center">
      <div className="bg-navy py-3 text-lg font-bold text-white" style={exact}>{name}</div>
      <p className="mt-4 text-xl font-extrabold">Scannez pour commander</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt="" className="mx-auto my-3 h-48 w-48" />}
      <p className="mx-auto mb-2 inline-block rounded-full bg-brand px-5 py-1.5 text-lg font-bold text-white" style={exact}>{table.name}</p>
      <p className="pb-3 text-xs text-muted">Propulsé par SERVIO</p>
    </div>
  );
}

function TableModal({ table, zones, onClose }: { table: Table | "new"; zones: string[]; onClose: () => void }) {
  const count = useServio((s) => s.tables.length);
  const base = table === "new" ? null : table;
  const [form, setForm] = useState({ name: base?.name ?? `Table ${count + 1}`, zone: base?.zone ?? zones[0] ?? "Salle", seats: base?.seats ?? 4 });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try { await saveTable({ ...form, name: form.name.trim(), id: base?.id }); toast.success(base ? "Table mise à jour" : "Table créée", { text: "Son QR code est prêt." }); onClose(); }
    catch (e) { toast.error("Enregistrement impossible", { text: errorMessage(e) }); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!base) return;
    if (!(await confirm({ title: `Supprimer ${base.name} ?`, text: "Son QR code ne fonctionnera plus. Les clients qui le scanneront verront un message d'erreur.", confirmLabel: "Supprimer la table" }))) return;
    try { await deleteTable(base.id); toast.success("Table supprimée"); onClose(); } catch (e) { toast.error("Suppression impossible", { text: errorMessage(e) }); }
  };

  return (
    <Modal open onClose={onClose} size="sm" icon={<QrCode size={20} />} title={base ? "Modifier la table" : "Nouvelle table"}
      footer={<>
        {base && <Button variant="ghost" className="mr-auto text-bad hover:bg-bad-50 hover:text-bad" onClick={remove}><Trash2 size={16} /> Supprimer</Button>}
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button disabled={!form.name.trim()} loading={busy} onClick={save}>{base ? "Enregistrer" : "Créer la table"}</Button>
      </>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Nom"><Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Zone">
          <Input list="zones" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} placeholder="Salle, Terrasse, Étage…" />
          <datalist id="zones">{zones.map((z) => <option key={z} value={z} />)}</datalist>
        </Field>
        <div><p className="mb-1.5 text-[13px] font-semibold text-ink-2">Nombre de places</p><Stepper value={form.seats} onChange={(v) => setForm({ ...form, seats: v })} min={1} max={30} /></div>
      </form>
    </Modal>
  );
}
