"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Download, ExternalLink, Globe, Pencil, Plus, Printer, QrCode, Trash2, Users } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, Modal } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { useServio } from "@/lib/store";
import { downloadTableCard, useOrigin, useQR } from "@/lib/qr";
import type { Table } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function TablesPage() {
  const { tables, restaurant, orders } = useServio();
  const origin = useOrigin();
  const [editing, setEditing] = useState<Table | "new" | null>(null);
  const zones = [...new Set(tables.map((t) => t.zone))];
  const remoteUrl = `${origin}/r/${restaurant.slug}`;

  return (
    <div className="animate-in">
      <div className="no-print">
        <PageHeader
          title="Tables & QR codes"
          subtitle="Chaque table a son QR code : le client scanne, commande, et la commande arrive avec le numéro de table."
          actions={<>
            <Button variant="secondary" onClick={() => window.print()} disabled={!tables.length}><Printer size={16} /> Imprimer tous les QR</Button>
            <Button onClick={() => setEditing("new")}><Plus size={16} /> Nouvelle table</Button>
          </>}
        />

        <RemoteLinkCard url={remoteUrl} />

        {tables.length === 0 ? (
          <Card className="mt-6"><EmptyState icon={<QrCode size={20} />} title="Aucune table" text="Créez vos tables pour générer leurs QR codes." action={<Button onClick={() => setEditing("new")}><Plus size={16} /> Nouvelle table</Button>} /></Card>
        ) : zones.map((zone) => (
          <section key={zone} className="mt-8">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-2">{zone} <span className="text-muted font-normal">· {tables.filter((t) => t.zone === zone).length} tables</span></h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {tables.filter((t) => t.zone === zone).map((t) => (
                <TableCard
                  key={t.id}
                  table={t}
                  url={`${origin}/r/${restaurant.slug}/t/${t.id}`}
                  busy={orders.filter((o) => o.tableId === t.id && ["nouvelle", "preparation", "prete"].includes(o.status)).length}
                  onEdit={() => setEditing(t)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <PrintSheet origin={origin} />
      {editing && <TableModal key={editing === "new" ? "new" : editing.id} table={editing} zones={zones} onClose={() => setEditing(null)} />}
    </div>
  );
}

function RemoteLinkCard({ url }: { url: string }) {
  const restaurant = useServio((s) => s.restaurant);
  const qr = useQR(url);
  const [copied, setCopied] = useState(false);
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <div className="grid h-28 w-28 shrink-0 place-items-center rounded-2xl border border-line bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr && <img src={qr} alt="QR mini-site" className="h-full w-full" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Globe size={16} className="text-brand" />
            <p className="font-semibold">Mini-site de commande à distance</p>
            <Badge tone="ok" dot>En ligne</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">À partager sur WhatsApp, Instagram, Facebook… Les clients commandent à emporter{restaurant.acceptsDelivery ? " ou en livraison" : ""}.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="max-w-full truncate rounded-lg bg-canvas px-3 py-2 text-[13px] text-ink-2">{url}</code>
            <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copié" : "Copier"}
            </Button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Commandez chez ${restaurant.name} en ligne 👉 ${url}`)}`} target="_blank" rel="noreferrer">
              <Button size="sm" variant="secondary">WhatsApp</Button>
            </a>
            <Link href={url} target="_blank"><Button size="sm" variant="ghost"><ExternalLink size={14} /> Ouvrir</Button></Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

function TableCard({ table, url, busy, onEdit }: { table: Table; url: string; busy: number; onEdit: () => void }) {
  const restaurant = useServio((s) => s.restaurant);
  const qr = useQR(url);
  return (
    <Card className="group p-4 transition hover:shadow-pop">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold">{table.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted"><Users size={12} /> {table.seats} places</p>
        </div>
        {busy > 0 ? <Badge tone="brand" dot>{busy} en cours</Badge> : <Badge>Libre</Badge>}
      </div>
      <div className="mx-auto my-4 aspect-square w-40 rounded-xl border border-line bg-white p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt={`QR ${table.name}`} className="h-full w-full" /> : <div className="h-full w-full animate-pulse rounded-lg bg-line-2" />}
      </div>
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" className="flex-1" onClick={() => downloadTableCard({ url, restaurant: restaurant.name, label: table.name, color: restaurant.logoColor, filename: `qr-${table.name.toLowerCase().replace(/\s+/g, "-")}.png` })}>
          <Download size={14} /> Carte PNG
        </Button>
        <Link href={url} target="_blank"><Button size="sm" variant="secondary" aria-label="Tester"><ExternalLink size={14} /></Button></Link>
        <Button size="sm" variant="ghost" onClick={onEdit} aria-label="Modifier"><Pencil size={14} /></Button>
      </div>
    </Card>
  );
}

/** Planche d'impression : visible uniquement à l'impression (Ctrl+P). */
function PrintSheet({ origin }: { origin: string }) {
  const { tables, restaurant } = useServio();
  return (
    <div className="hidden print:grid print:grid-cols-2 print:gap-6">
      {tables.map((t) => <PrintCard key={t.id} table={t} url={`${origin}/r/${restaurant.slug}/t/${t.id}`} />)}
    </div>
  );
}
function PrintCard({ table, url }: { table: Table; url: string }) {
  const restaurant = useServio((s) => s.restaurant);
  const qr = useQR(url);
  return (
    <div className="break-inside-avoid overflow-hidden rounded-2xl border border-line text-center">
      <div className="py-3 text-lg font-semibold text-white" style={{ background: restaurant.logoColor, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>{restaurant.name}</div>
      <p className="mt-4 text-xl font-bold">Scannez pour commander</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt="" className="mx-auto my-3 h-48 w-48" />}
      <p className={cn("mx-auto mb-2 inline-block rounded-full bg-ink px-5 py-1.5 text-lg font-bold text-white")} style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>{table.name}</p>
      <p className="pb-3 text-xs text-muted">Propulsé par Servio</p>
    </div>
  );
}

function TableModal({ table, zones, onClose }: { table: Table | "new"; zones: string[]; onClose: () => void }) {
  const { upsertTable, deleteTable, tables } = useServio();
  const base = table === "new" ? null : table;
  const [form, setForm] = useState({ name: base?.name ?? `Table ${tables.length + 1}`, zone: base?.zone ?? zones[0] ?? "Salle", seats: base?.seats ?? 4 });
  return (
    <Modal open onClose={onClose} size="sm" title={base ? "Modifier la table" : "Nouvelle table"} footer={<>
      {base && <Button variant="danger" className="mr-auto" onClick={() => { if (confirm(`Supprimer ${base.name} ? Son QR code ne fonctionnera plus.`)) { deleteTable(base.id); onClose(); } }} aria-label="Supprimer"><Trash2 size={15} /></Button>}
      <Button variant="secondary" onClick={onClose}>Annuler</Button>
      <Button disabled={!form.name.trim()} onClick={() => { upsertTable({ ...form, id: base?.id }); onClose(); }}>{base ? "Enregistrer" : "Créer"}</Button>
    </>}>
      <div className="space-y-4">
        <Field label="Nom"><Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Zone">
            <Input list="zones" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />
            <datalist id="zones">{zones.map((z) => <option key={z} value={z} />)}</datalist>
          </Field>
          <Field label="Places"><Input type="number" min={1} value={form.seats} onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} /></Field>
        </div>
      </div>
    </Modal>
  );
}
