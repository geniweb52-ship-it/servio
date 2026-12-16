"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Coins, RefreshCw, Store } from "lucide-react";
import { Badge, Button, Card, ChipGroup, DataTable, EmptyState, PageHeader, SearchInput, Skeleton } from "@/components/ui";
import { ActivateModal } from "@/components/admin/activate-modal";
import { LoadError, Pager, StateBadge, dateOnly, planName, relativeDays, useAdminBadges, useLoad } from "@/components/admin/shared";
import { listRestaurants, type AdminRestaurant, type RestaurantFilter } from "@/lib/services/admin";
import { timeAgo } from "@/lib/utils";

const FILTERS: { value: RestaurantFilter; label: string }[] = [
  { value: "a_valider", label: "Paiements à valider" },
  { value: "tous", label: "Tous" },
  { value: "essai", label: "En essai" },
  { value: "actif", label: "Payés" },
  { value: "bloques", label: "Bloqués" },
  { value: "suspendu", label: "Suspendus" },
  { value: "archive", label: "Archivés" },
];

export default function AdminRestaurantsPage() {
  return <Suspense><RestaurantsList /></Suspense>;
}

function RestaurantsList() {
  const router = useRouter();
  const params = useSearchParams();
  const [state, setState] = useState<RestaurantFilter>((params.get("state") as RestaurantFilter) || "tous");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [activating, setActivating] = useState<AdminRestaurant | null>(null);
  const refreshBadges = useAdminBadges((s) => s.refresh);

  // Recherche lancée 300 ms après la dernière frappe.
  useEffect(() => { const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);

  const { data, error, loading, reload } = useLoad(() => listRestaurants({ q, state, page }), [q, state, page]);

  const pick = (v: RestaurantFilter) => { setState(v); setPage(1); router.replace(`/admin/restaurants?state=${v}`, { scroll: false }); };

  return (
    <>
      <PageHeader
        title="Restaurants"
        subtitle="Le client règle hors application (Wave, Orange Money, espèces). Validez son paiement ici pour activer ou prolonger son compte."
        actions={<Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>}
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <ChipGroup value={state} onChange={pick} options={FILTERS.map((f) => ({ ...f, count: data?.counts[f.value] }))} />
        <SearchInput value={search} onChange={setSearch} placeholder="Nom, ville, e-mail, téléphone…" className="lg:w-80" />
      </div>

      {error && !data ? <LoadError error={error} onRetry={reload} /> : (
        <Card className="overflow-hidden">
          {!data ? (
            <div className="space-y-3 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <>
              <DataTable
                rows={data.items}
                rowKey={(r) => r.id}
                onRowClick={(r) => router.push(`/admin/restaurants/${r.id}`)}
                empty={<EmptyState icon={<Store size={20} />} title="Aucun restaurant" text={q ? "Aucun résultat pour cette recherche." : "Aucun restaurant dans cette catégorie."} />}
                columns={[
                  { key: "name", header: "Restaurant", cell: (r) => (
                    <div className="min-w-0"><p className="font-semibold text-ink">{r.name}</p><p className="text-xs text-muted">{r.city} · /r/{r.slug}</p></div>
                  ) },
                  { key: "owner", header: "Gérant", cell: (r) => r.owner ? (
                    <div className="min-w-0"><p className="text-ink-2">{r.owner.name}</p><p className="text-xs text-muted">{r.owner.phone || r.owner.email}</p></div>
                  ) : <span className="text-muted">—</span> },
                  { key: "state", header: "État", cell: (r) => (
                    <div className="flex flex-col items-start gap-1">
                      <StateBadge state={r.state} />
                      {r.subscription?.requestedPlanId && r.state !== "archive" && <Badge tone="brand" size="sm">Demande {planName[r.subscription.requestedPlanId]}</Badge>}
                    </div>
                  ) },
                  { key: "renews", header: "Échéance", cell: (r) => r.subscription ? (
                    <div><p className="text-ink-2">{dateOnly(r.subscription.renewsAt)}</p><p className="text-xs text-muted">{relativeDays(r.subscription.renewsAt)}</p></div>
                  ) : "—" },
                  { key: "activity", header: "Activité", cell: (r) => (
                    <div><p className="text-ink-2">{r.ordersCount} commande(s)</p><p className="text-xs text-muted">{r.lastOrderAt ? `dernière ${timeAgo(r.lastOrderAt)}` : `inscrit ${timeAgo(r.createdAt)}`}</p></div>
                  ) },
                  { key: "action", header: "", align: "right", cell: (r) => r.state !== "archive" && (
                    <Button size="sm" variant={r.subscription?.requestedPlanId ? "primary" : "secondary"} onClick={(e) => { e.stopPropagation(); setActivating(r); }}>
                      <Coins size={15} /> Valider un paiement
                    </Button>
                  ) },
                ]}
                mobile={(r) => (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="font-semibold text-ink">{r.name}</p><p className="text-xs text-muted">{r.city} · {r.owner?.name ?? "—"}</p></div>
                      <StateBadge state={r.state} />
                    </div>
                    {r.subscription && <p className="text-xs text-muted">Échéance {dateOnly(r.subscription.renewsAt)} ({relativeDays(r.subscription.renewsAt)})</p>}
                    {r.subscription?.requestedPlanId && r.state !== "archive" && (
                      <Button size="sm" className="w-full" onClick={(e) => { e.stopPropagation(); setActivating(r); }}><Coins size={15} /> Valider le paiement {planName[r.subscription.requestedPlanId]}</Button>
                    )}
                  </div>
                )}
              />
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )}
        </Card>
      )}

      <ActivateModal
        restaurant={activating ? { id: activating.id, name: activating.name, requestedPlanId: activating.subscription?.requestedPlanId, requestedCycle: activating.subscription?.requestedCycle } : null}
        onClose={() => setActivating(null)}
        onDone={() => { void reload(); void refreshBadges(); }}
      />
    </>
  );
}
