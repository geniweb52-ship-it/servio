"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Globe, Lock, LockOpen, RefreshCw, ShieldCheck, ShieldX, XCircle } from "lucide-react";
import { Badge, Button, Card, CardHeader, DataTable, EmptyState, PageHeader, PageSkeleton, Segmented, StatCard, toast } from "@/components/ui";
import { LoadError, dateTime, useAdminBadges, useLoad } from "@/components/admin/shared";
import { errorMessage } from "@/lib/api/client";
import { getSecurity, unlockEmail, type LoginAttempt } from "@/lib/services/admin";
import { timeAgo } from "@/lib/utils";

const reasonLabel: Record<LoginAttempt["reason"], string> = {
  ok: "Connexion réussie",
  mauvais_identifiants: "Mauvais e-mail ou mot de passe",
  verrouille: "Refusée : adresse verrouillée",
  code_2fa_incorrect: "Code 2FA incorrect",
};

/** Connexions, verrouillages et double authentification des super-admins. */
export default function AdminSecurityPage() {
  const [only, setOnly] = useState<"toutes" | "echecs">("echecs");
  const { data, error, loading, reload } = useLoad(() => getSecurity({ only }), [only]);
  const refreshBadges = useAdminBadges((s) => s.refresh);

  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;

  const unlock = async (email: string) => {
    try { await unlockEmail(email); toast.success(`${email} déverrouillé`); void reload(); void refreshBadges(); }
    catch (e) { toast.error("Déverrouillage impossible", { text: errorMessage(e) }); }
  };

  return (
    <>
      <PageHeader
        title="Sécurité"
        subtitle="Après 5 mauvais mots de passe en 15 minutes, l'adresse est bloquée 15 minutes. Les super-admins se connectent obligatoirement avec un code à 6 chiffres."
        actions={<Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Connexions réussies (24 h)" value={data.stats.successes24h} icon={CheckCircle2} />
        <StatCard label="Échecs (24 h)" value={data.stats.failures24h} icon={XCircle} tone={data.stats.failures24h > 20 ? "warn" : "default"} />
        <StatCard label="Adresses IP en échec (24 h)" value={data.stats.suspiciousIps24h} icon={Globe} />
        <StatCard label="Adresses verrouillées" value={data.stats.locked} icon={Lock} tone={data.stats.locked ? "bad" : "default"} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Adresses verrouillées" subtitle="Elles se débloquent seules au bout de 15 minutes." icon={<Lock size={18} />} />
          {data.locked.length === 0 ? <EmptyState compact icon={<LockOpen size={20} />} title="Aucun verrouillage en cours" /> : (
            <ul className="divide-y divide-line pt-3">
              {data.locked.map((l) => (
                <li key={l.email} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{l.email}</p><p className="text-xs text-muted">{l.failures} échecs · dernier {timeAgo(l.lastAt)}</p></div>
                  <Button size="sm" variant="secondary" onClick={() => void unlock(l.email)}><LockOpen size={14} /> Déverrouiller</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Super-admins" subtitle="Accès à toute la plateforme" icon={<ShieldCheck size={18} />} action={<Link href="/admin/comptes" className="text-sm font-semibold text-brand-700 hover:underline">Gérer</Link>} />
          <ul className="divide-y divide-line pt-3">
            {data.admins.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                    {a.name} {!a.active && <Badge size="sm" tone="bad">Désactivé</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted">{a.email} · {a.lastSeenAt ? `vu ${timeAgo(a.lastSeenAt)}` : "jamais connecté"}</p>
                </div>
                {a.mfaEnabled ? (
                  <div className="text-right">
                    <Badge tone="ok" size="sm"><ShieldCheck size={11} /> 2FA active</Badge>
                    <p className={a.recoveryCodesLeft <= 2 ? "mt-1 text-[11px] font-semibold text-warn" : "mt-1 text-[11px] text-muted"}>{a.recoveryCodesLeft} code(s) de secours</p>
                  </div>
                ) : <Badge tone="warn" size="sm"><ShieldX size={11} /> 2FA à configurer</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-5 overflow-hidden">
        <CardHeader title="Tentatives de connexion" subtitle="Les 150 dernières" icon={<AlertTriangle size={18} />}
          action={<Segmented size="sm" value={only} onChange={setOnly} options={[{ value: "echecs", label: "Échecs" }, { value: "toutes", label: "Toutes" }]} />} />
        <div className="pt-3">
          <DataTable
            rows={data.attempts} rowKey={(a) => a.id}
            empty={<EmptyState compact icon={<CheckCircle2 size={20} />} title="Aucune tentative" />}
            columns={[
              { key: "at", header: "Quand", cell: (a) => <span className="text-ink-2">{dateTime(a.at)}</span> },
              { key: "email", header: "Adresse", cell: (a) => <span className="font-medium text-ink">{a.email}</span> },
              { key: "result", header: "Résultat", cell: (a) => <Badge size="sm" tone={a.success ? "ok" : a.reason === "verrouille" ? "bad" : "warn"}>{reasonLabel[a.reason]}</Badge> },
              { key: "ip", header: "Adresse IP", cell: (a) => <span className="font-mono text-xs text-muted">{a.ip ?? "—"}</span> },
              { key: "ua", header: "Appareil", cell: (a) => <span className="line-clamp-1 max-w-64 text-xs text-muted" title={a.userAgent ?? undefined}>{a.userAgent ?? "—"}</span> },
            ]}
            mobile={(a) => (
              <div>
                <div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold text-ink">{a.email}</span><Badge size="sm" tone={a.success ? "ok" : "warn"}>{a.success ? "OK" : "Échec"}</Badge></div>
                <p className="text-xs text-muted">{dateTime(a.at)} · {reasonLabel[a.reason]} · {a.ip ?? "—"}</p>
              </div>
            )}
          />
        </div>
      </Card>
    </>
  );
}
