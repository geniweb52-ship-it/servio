"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Coins, Download, ReceiptText, RefreshCw } from "lucide-react";
import { Badge, Button, Card, DataTable, EmptyState, Input, PageHeader, SearchInput, Segmented, Select, Skeleton, StatCard, toast } from "@/components/ui";
import { ReasonModal } from "@/components/admin/reason-modal";
import { LoadError, Pager, dateOnly, methodName, planName, useLoad } from "@/components/admin/shared";
import { errorMessage } from "@/lib/api/client";
import { cancelInvoice, exportInvoices, listInvoices, type AdminInvoice, type InvoiceQuery } from "@/lib/services/admin";
import type { PaymentMethod } from "@/lib/types";
import { cn, fcfa } from "@/lib/utils";

type Period = "mois" | "mois_precedent" | "annee" | "tout" | "perso";
const iso = (d: Date) => d.toISOString().slice(0, 10);

function periodRange(p: Period, custom: { from: string; to: string }): { from?: string; to?: string } {
  const now = new Date();
  if (p === "mois") return { from: iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))) };
  if (p === "mois_precedent") return {
    from: iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))),
    to: iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0))),
  };
  if (p === "annee") return { from: `${now.getUTCFullYear()}-01-01` };
  if (p === "perso") return { from: custom.from || undefined, to: custom.to || undefined };
  return {};
}

/** Paiements reçus (validés par All-In-Tech) et factures, avec export comptable. */
export default function AdminPaymentsPage() {
  const [period, setPeriod] = useState<Period>("mois");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [status, setStatus] = useState<"tous" | "payee" | "annulee">("tous");
  const [method, setMethod] = useState<PaymentMethod | "tous">("tous");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [cancelling, setCancelling] = useState<AdminInvoice | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => { const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  const query: InvoiceQuery = useMemo(() => ({ ...periodRange(period, custom), status, method, q, page }), [period, custom, status, method, q, page]);
  const { data, error, loading, reload } = useLoad(() => listInvoices(query), [query]);

  const download = async () => {
    setExporting(true);
    try {
      const blob = await exportInvoices(query);
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href: url, download: `factures-servio-${iso(new Date())}.csv` }).click();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error("Export impossible", { text: errorMessage(e) }); }
    finally { setExporting(false); }
  };

  return (
    <>
      <PageHeader
        title="Paiements & factures"
        subtitle="Chaque paiement validé crée une facture payée. Une erreur de saisie s'annule avec un motif, rien n'est effacé."
        actions={<>
          <Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>
          <Button size="sm" onClick={() => void download()} loading={exporting}><Download size={15} /> Exporter (Excel)</Button>
        </>}
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <Segmented value={period} onChange={(v) => { setPeriod(v); setPage(1); }} options={[
          { value: "mois", label: "Ce mois" }, { value: "mois_precedent", label: "Mois dernier" }, { value: "annee", label: "Cette année" },
          { value: "tout", label: "Tout" }, { value: "perso", label: "Dates…" },
        ]} />
        {period === "perso" && (
          <div className="flex items-center gap-2">
            <Input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="w-40" aria-label="Du" />
            <span className="text-muted">→</span>
            <Input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="w-40" aria-label="Au" />
          </div>
        )}
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Restaurant ou n° de facture…" className="sm:w-80" />
        <Select value={method} onChange={(e) => { setMethod(e.target.value as PaymentMethod | "tous"); setPage(1); }} className="sm:w-48">
          <option value="tous">Tous les moyens</option>
          {(["wave", "orange_money", "especes", "carte"] as const).map((m) => <option key={m} value={m}>{methodName[m]}</option>)}
        </Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }} className="sm:w-44">
          <option value="tous">Toutes</option><option value="payee">Payées</option><option value="annulee">Annulées</option>
        </Select>
      </div>

      {error && !data ? <LoadError error={error} onRetry={reload} /> : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard tone="navy" label="Encaissé sur la période" value={data ? fcfa(data.totals.paidAmount) : "…"} icon={Coins} hint={data ? `${data.totals.paidCount} paiement(s)` : undefined} />
            {(["wave", "orange_money", "especes"] as const).map((m) => {
              const row = data?.totals.byMethod.find((b) => b.method === m);
              return <StatCard key={m} label={methodName[m]} value={data ? fcfa(row?.amount ?? 0) : "…"} hint={`${row?.count ?? 0} paiement(s)`} />;
            })}
          </div>

          <Card className="overflow-hidden">
            {!data ? <div className="space-y-3 p-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-11" />)}</div> : (
              <>
                <DataTable
                  rows={data.items} rowKey={(i) => i.id}
                  rowClassName={(i) => (i.status === "annulee" ? "opacity-60" : undefined)}
                  empty={<EmptyState icon={<ReceiptText size={20} />} title="Aucune facture" text="Aucun paiement validé sur cette période." />}
                  columns={[
                    { key: "number", header: "Facture", cell: (i) => <span className="font-mono text-xs font-semibold text-ink">{i.number}</span> },
                    { key: "date", header: "Date", cell: (i) => dateOnly(i.paidAt ?? i.issuedAt) },
                    { key: "restaurant", header: "Restaurant", cell: (i) => i.restaurant
                      ? <Link href={`/admin/restaurants/${i.restaurant.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">{i.restaurant.name}</Link> : "—" },
                    { key: "plan", header: "Offre", cell: (i) => i.plan?.name ?? planName[i.planId] },
                    { key: "method", header: "Moyen", cell: (i) => (i.method ? methodName[i.method] : "—") },
                    { key: "status", header: "Statut", cell: (i) => i.status === "annulee"
                      ? <span title={i.cancelReason ?? undefined}><Badge size="sm">Annulée</Badge></span> : <Badge size="sm" tone="ok">Payée</Badge> },
                    { key: "amount", header: "Montant", align: "right", cell: (i) => <span className={cn("font-semibold tabular", i.status === "annulee" && "line-through")}>{fcfa(i.amount)}</span> },
                    { key: "act", header: "", align: "right", cell: (i) => i.status !== "annulee" && <Button size="xs" variant="ghost" onClick={() => setCancelling(i)}>Annuler</Button> },
                  ]}
                  mobile={(i) => (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{i.restaurant?.name}</p>
                        <p className="text-xs text-muted">{i.number} · {dateOnly(i.paidAt ?? i.issuedAt)} · {i.method ? methodName[i.method] : "—"}</p>
                        {i.status === "annulee" && <p className="mt-1 text-xs text-bad">Annulée{i.cancelReason ? ` : ${i.cancelReason}` : ""}</p>}
                      </div>
                      <span className={cn("font-semibold tabular", i.status === "annulee" && "line-through")}>{fcfa(i.amount)}</span>
                    </div>
                  )}
                />
                <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
              </>
            )}
          </Card>
        </>
      )}

      <ReasonModal
        open={!!cancelling} onClose={() => setCancelling(null)} required
        title={`Annuler la facture ${cancelling?.number ?? ""} ?`} confirmLabel="Annuler la facture"
        text="Pour une saisie en double ou une erreur de montant. La facture reste visible (annulée) et sort des encaissements. La période d'abonnement n'est pas modifiée : suspendez le restaurant si nécessaire."
        onConfirm={async (reason) => {
          try { await cancelInvoice(cancelling!.id, reason ?? ""); toast.success("Facture annulée"); void reload(); }
          catch (e) { toast.error("Annulation impossible", { text: errorMessage(e) }); }
        }}
      />
    </>
  );
}
