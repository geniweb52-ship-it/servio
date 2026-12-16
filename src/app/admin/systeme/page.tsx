"use client";

import { Activity, Database, RefreshCw, Server, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, CardHeader, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import { LoadError, dateTime, useLoad } from "@/components/admin/shared";
import { getSystem } from "@/lib/services/admin";
import { num } from "@/lib/utils";

const countLabel: Record<string, string> = {
  restaurants: "Restaurants", users: "Comptes", orders: "Commandes", dishes: "Plats", stockItems: "Articles de stock",
  movements: "Mouvements de stock", invoices: "Factures", audit: "Entrées du journal", errors: "Erreurs (groupes)", loginAttempts: "Tentatives de connexion",
};

function uptime(s: number) {
  const d = Math.floor(s / 86_400), h = Math.floor((s % 86_400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d} j ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
}

/** État technique de la plateforme : API, base de données, volumes, réglages de sécurité. */
export default function AdminSystemPage() {
  const { data, error, loading, reload } = useLoad(getSystem, []);
  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;
  const { api, database, counts, security } = data;

  return (
    <>
      <PageHeader title="Système" subtitle="Pour vérifier en un coup d'œil que tout tourne, et donner les bonnes informations à un développeur."
        actions={<Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="navy" label="API" value={<span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#5be39a]" /> En ligne</span>} icon={Server} hint={`depuis ${uptime(api.uptimeSeconds)}`} />
        <StatCard label="Base de données" value={database.status === "up" ? "Disponible" : "Hors service"} icon={Database} hint={`réponse en ${database.latencyMs} ms`} tone={database.latencyMs > 500 ? "warn" : "default"} />
        <StatCard label="Taille des données" value={`${num(database.sizeMb)} Mo`} icon={Activity} />
        <StatCard label="Super-admins avec 2FA" value={`${security.adminsWithMfa} / ${security.adminsActive}`} icon={ShieldCheck} tone={security.adminsWithMfa < security.adminsActive ? "warn" : "default"} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Application" icon={<Server size={18} />} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 p-5 text-sm">
            <dt className="text-muted">Version de l&apos;API</dt><dd className="font-mono text-ink">{api.version}</dd>
            <dt className="text-muted">Environnement</dt><dd><Badge size="sm" tone={api.environment === "production" ? "ok" : "info"}>{api.environment}</Badge></dd>
            <dt className="text-muted">Node.js</dt><dd className="font-mono text-ink">{api.node}</dd>
            <dt className="text-muted">Démarrée le</dt><dd className="text-ink">{dateTime(api.startedAt)}</dd>
            <dt className="text-muted">Mémoire</dt><dd className="text-ink">{api.memoryMb.rss} Mo (dont {api.memoryMb.heapUsed} Mo utilisés)</dd>
            <dt className="text-muted">Base de données</dt><dd className="text-ink">{database.version}</dd>
          </dl>
        </Card>

        <Card>
          <CardHeader title="Sécurité" icon={<ShieldCheck size={18} />} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 p-5 text-sm">
            <dt className="text-muted">Double authentification</dt><dd className="text-ink">{security.mfaRequired ? "Obligatoire pour les super-admins" : "Facultative"}</dd>
            <dt className="text-muted">Verrouillage</dt><dd className="text-ink">après {security.loginLockAfter} mauvais mots de passe (15 min)</dd>
            <dt className="text-muted">Limite de requêtes</dt><dd className="text-ink">{security.rateLimitPerMinute} / minute par compte ; 10 / minute pour la connexion et les commandes en ligne</dd>
            <dt className="text-muted">Mots de passe</dt><dd className="text-ink">chiffrés (scrypt), jamais lisibles, même par All-In-Tech</dd>
          </dl>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Volumes" icon={<Database size={18} />} />
          <dl className="grid grid-cols-2 gap-2 p-5 sm:grid-cols-3">
            {Object.entries(counts).map(([k, v]) => (
              <div key={k} className="rounded-xl bg-canvas px-3 py-2.5"><dt className="text-xs text-muted">{countLabel[k] ?? k}</dt><dd className="font-display text-lg font-extrabold tabular text-ink">{num(v)}</dd></div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardHeader title="Dernières mises à jour de la base" subtitle="Migrations appliquées" icon={<Activity size={18} />} />
          <ul className="divide-y divide-line pt-3">
            {database.migrations.map((m) => (
              <li key={m.name} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                <span className="truncate font-mono text-xs text-ink">{m.name}</span>
                <span className="shrink-0 text-xs text-muted">{dateTime(m.appliedAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
