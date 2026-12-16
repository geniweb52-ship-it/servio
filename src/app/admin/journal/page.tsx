"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RefreshCw, ScrollText } from "lucide-react";
import { Button, Card, DataTable, EmptyState, PageHeader, SearchInput, Select, Skeleton } from "@/components/ui";
import { LoadError, Pager, dateTime, roleName, useLoad } from "@/components/admin/shared";
import { listAudit } from "@/lib/services/admin";
import type { Role } from "@/lib/types";

/** Libellés lisibles des familles d'actions du journal. */
const actionLabel: Record<string, string> = {
  "restaurant.activate": "Paiement validé", "restaurant.suspend": "Suspension", "restaurant.reactivate": "Suspension levée",
  "restaurant.extend": "Prolongation", "restaurant.change_plan": "Offre corrigée", "restaurant.archive": "Archivage",
  "restaurant.restore": "Restauration", "restaurant.update": "Infos restaurant", "restaurant.support": "Mode support",
  "user.update": "Compte modifié", "user.reset_password": "Mot de passe temporaire", "user.revoke_sessions": "Déconnexion forcée",
  "user.unlock": "Déverrouillage", "user.reset_2fa": "2FA réinitialisée", "admin.create": "Nouveau super-admin",
  "invoice.cancel": "Facture annulée", "plan.update": "Offre modifiée", "security.unlock": "Déverrouillage",
  "error.resolve": "Erreur résolue", "auth.password_changed": "Mot de passe changé", "auth.mfa_enabled": "2FA activée",
  "auth.recovery_codes": "Codes de secours", "auth.recovery_code_used": "Code de secours utilisé",
};

/** Journal d'activité : toutes les actions sensibles, qui, quand, depuis quelle adresse. */
export default function AdminJournalPage() {
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  const { data, error, loading, reload } = useLoad(() => listAudit({ action: action || undefined, q: q || undefined, page }), [action, q, page]);

  return (
    <>
      <PageHeader
        title="Journal d'activité"
        subtitle="Chaque action sensible est enregistrée et ne peut pas être modifiée : paiements, suspensions, comptes, mots de passe, consultations en mode support."
        actions={<Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher dans le journal…" className="sm:w-96" />
        <Select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className="sm:w-64">
          <option value="">Toutes les actions</option>
          {(data?.actions ?? []).map((a) => <option key={a} value={a}>{actionLabel[a] ?? a}</option>)}
        </Select>
      </div>

      {error && !data ? <LoadError error={error} onRetry={reload} /> : (
        <Card className="overflow-hidden">
          {!data ? <div className="space-y-3 p-5">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div> : (
            <>
              <DataTable
                rows={data.items} rowKey={(a) => a.id}
                empty={<EmptyState icon={<ScrollText size={20} />} title="Rien dans le journal" text="Aucune action ne correspond à ces filtres." />}
                columns={[
                  { key: "at", header: "Quand", cell: (a) => <span className="whitespace-nowrap text-ink-2">{dateTime(a.at)}</span> },
                  { key: "who", header: "Qui", cell: (a) => <div><p className="font-medium text-ink">{a.actorName}</p>{a.actorRole && <p className="text-xs text-muted">{roleName[a.actorRole as Role] ?? a.actorRole}</p>}</div> },
                  { key: "what", header: "Action", cell: (a) => <div className="max-w-xl"><p className="text-xs font-semibold uppercase tracking-wide text-muted">{actionLabel[a.action] ?? a.action}</p><p className="text-ink">{a.summary}</p></div> },
                  { key: "restaurant", header: "Restaurant", cell: (a) => a.restaurantId
                    ? <Link href={`/admin/restaurants/${a.restaurantId}`} className="text-ink-2 hover:text-brand-700 hover:underline">{a.restaurantName ?? "Voir"}</Link> : <span className="text-muted">—</span> },
                  { key: "ip", header: "Adresse IP", cell: (a) => <span className="font-mono text-xs text-muted">{a.ip ?? "—"}</span> },
                ]}
                mobile={(a) => (
                  <div>
                    <p className="text-xs text-muted">{dateTime(a.at)} · {a.actorName}</p>
                    <p className="mt-0.5 text-sm text-ink">{a.summary}</p>
                    {a.restaurantName && <p className="text-xs text-ink-2">{a.restaurantName}</p>}
                  </div>
                )}
              />
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )}
        </Card>
      )}
    </>
  );
}
