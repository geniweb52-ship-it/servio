"use client";

import Link from "next/link";
import { useState } from "react";
import { Bug, CheckCircle2, Monitor, RefreshCw, RotateCcw, Server } from "lucide-react";
import { Badge, Button, Card, ChipGroup, Drawer, EmptyState, PageHeader, Segmented, Skeleton, toast } from "@/components/ui";
import { LoadError, Pager, dateTime, useAdminBadges, useLoad } from "@/components/admin/shared";
import { errorMessage } from "@/lib/api/client";
import { getError, listErrors, reopenError, resolveError, type ErrorEntry } from "@/lib/services/admin";
import { timeAgo } from "@/lib/utils";

/**
 * Erreurs de la plateforme, regroupées : pannes de l'API (500) et pages qui plantent chez un restaurant ou un client.
 * Une erreur « résolue » qui se reproduit est rouverte automatiquement.
 */
export default function AdminErrorsPage() {
  const [state, setState] = useState<"ouvertes" | "resolues" | "toutes">("ouvertes");
  const [source, setSource] = useState<"toutes" | "api" | "web">("toutes");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ErrorEntry | null>(null);
  const { data, error, loading, reload } = useLoad(() => listErrors({ state, source, page }), [state, source, page]);
  const refreshBadges = useAdminBadges((s) => s.refresh);

  const toggle = async (e: ErrorEntry) => {
    try {
      if (e.resolvedAt) { await reopenError(e.id); toast.info("Erreur rouverte"); }
      else { await resolveError(e.id); toast.success("Erreur marquée résolue"); }
      setOpen(null); void reload(); void refreshBadges();
    } catch (err) { toast.error("Action impossible", { text: errorMessage(err) }); }
  };
  const show = async (e: ErrorEntry) => {
    setOpen(e);
    try { setOpen(await getError(e.id)); } catch { /* la liste suffit */ }
  };

  return (
    <>
      <PageHeader
        title="Erreurs"
        subtitle="Enregistrées automatiquement : vous voyez un problème avant qu'un restaurant ne vous appelle."
        actions={<Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ChipGroup value={state} onChange={(v) => { setState(v); setPage(1); }} options={[
          { value: "ouvertes", label: "À traiter", count: data?.counts.open },
          { value: "resolues", label: "Résolues" },
          { value: "toutes", label: "Toutes" },
        ]} />
        <Segmented size="sm" value={source} onChange={(v) => { setSource(v); setPage(1); }} options={[
          { value: "toutes", label: "Toutes" }, { value: "api", label: "Serveur" }, { value: "web", label: "Écrans" },
        ]} />
      </div>

      {error && !data ? <LoadError error={error} onRetry={reload} /> : (
        <Card className="overflow-hidden">
          {!data ? <div className="space-y-3 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div> : data.items.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={20} />} title={state === "ouvertes" ? "Aucune erreur à traiter" : "Aucune erreur"} text="Tout fonctionne normalement." />
          ) : (
            <>
              <ul className="divide-y divide-line">
                {data.items.map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => void show(e)} className="flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-canvas">
                      <span className={e.source === "api" ? "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-bad-50 text-bad" : "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-warn-50 text-warn"}>
                        {e.source === "api" ? <Server size={15} /> : <Monitor size={15} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-semibold text-ink">{e.message}</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {e.method && `${e.method} `}{e.path ?? "—"} · {e.restaurantName ? `${e.restaurantName} · ` : ""}dernière fois {timeAgo(e.lastAt)}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <Badge size="sm" tone={e.count >= 10 ? "bad" : "neutral"}>×{e.count}</Badge>
                        {e.resolvedAt && <Badge size="sm" tone="ok">Résolue</Badge>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )}
        </Card>
      )}

      <Drawer open={!!open} onClose={() => setOpen(null)} width="lg" title={open?.source === "api" ? "Erreur serveur" : "Erreur d'écran"} description={open?.message}
        footer={open && <Button variant={open.resolvedAt ? "secondary" : "success"} onClick={() => void toggle(open)}>
          {open.resolvedAt ? <><RotateCcw size={15} /> Rouvrir</> : <><CheckCircle2 size={15} /> Marquer comme résolue</>}
        </Button>}>
        {open && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
              <dt className="text-muted">Occurrences</dt><dd className="text-ink">{open.count}</dd>
              <dt className="text-muted">Première fois</dt><dd className="text-ink">{dateTime(open.firstAt)}</dd>
              <dt className="text-muted">Dernière fois</dt><dd className="text-ink">{dateTime(open.lastAt)}</dd>
              <dt className="text-muted">Route / page</dt><dd className="font-mono text-xs text-ink">{open.method} {open.path ?? "—"}</dd>
              {open.status && <><dt className="text-muted">Code</dt><dd className="text-ink">{open.status}</dd></>}
              <dt className="text-muted">Restaurant</dt><dd>{open.lastRestaurantId ? <Link href={`/admin/restaurants/${open.lastRestaurantId}`} className="text-brand-700 hover:underline">{open.restaurantName ?? "Voir"}</Link> : "—"}</dd>
              {open.lastRequestId && <><dt className="text-muted">N° de requête</dt><dd className="font-mono text-xs text-ink">{open.lastRequestId}</dd></>}
              {open.userAgent && <><dt className="text-muted">Appareil</dt><dd className="text-xs text-ink-2">{open.userAgent}</dd></>}
              {open.resolvedAt && <><dt className="text-muted">Résolue</dt><dd className="text-ink">{dateTime(open.resolvedAt)} par {open.resolvedBy}</dd></>}
            </dl>
            {open.stack && (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Bug size={13} /> Détail technique</p>
                <pre className="max-h-96 overflow-auto rounded-xl bg-navy-950 p-4 font-mono text-[11px] leading-relaxed text-white/85">{open.stack}</pre>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
