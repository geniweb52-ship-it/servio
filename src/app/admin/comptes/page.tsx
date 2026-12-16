"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, Pencil, RefreshCw, ShieldCheck, ShieldPlus, UsersRound } from "lucide-react";
import { Badge, Button, Card, ChipGroup, DataTable, EmptyState, Field, Input, Modal, PageHeader, SearchInput, Select, Skeleton, toast } from "@/components/ui";
import { UserActions } from "@/components/admin/user-actions";
import { LoadError, Pager, roleName, useAdminBadges, useLoad } from "@/components/admin/shared";
import { errorMessage } from "@/lib/api/client";
import { createAdmin, listUsers, updateUser, type AdminUser, type UserStatusFilter } from "@/lib/services/admin";
import type { Role } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

const ROLES: { value: Role | "tous"; label: string }[] = [
  { value: "tous", label: "Tous" }, { value: "gerant", label: "Gérants" }, { value: "manager", label: "Managers" },
  { value: "caissier", label: "Caissiers" }, { value: "cuisine", label: "Cuisine" }, { value: "super_admin", label: "Super-admins" },
];
const STATUSES: { value: UserStatusFilter; label: string }[] = [
  { value: "tous", label: "Tous les statuts" }, { value: "actifs", label: "Actifs" }, { value: "desactives", label: "Désactivés" },
  { value: "verrouilles", label: "Verrouillés (trop d'essais)" }, { value: "mot_de_passe_temporaire", label: "Mot de passe temporaire" },
];

/** Tous les comptes de la plateforme : personnel des restaurants et super-admins. */
export default function AdminAccountsPage() {
  const [role, setRole] = useState<Role | "tous">("tous");
  const [status, setStatus] = useState<UserStatusFilter>("tous");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [creating, setCreating] = useState(false);
  const refreshBadges = useAdminBadges((s) => s.refresh);

  useEffect(() => { const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  const { data, error, loading, reload } = useLoad(() => listUsers({ q, role, status, page }), [q, role, status, page]);
  const changed = () => { void reload(); void refreshBadges(); };

  return (
    <>
      <PageHeader
        title="Comptes"
        subtitle="Tous les utilisateurs de SERVIO. Mot de passe oublié, compte bloqué, départ d'un employé : tout se règle ici."
        actions={<>
          <Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>
          <Button size="sm" variant="navy" onClick={() => setCreating(true)}><ShieldPlus size={15} /> Nouveau super-admin</Button>
        </>}
      />

      <div className="mb-4 space-y-3">
        <ChipGroup value={role} onChange={(v) => { setRole(v); setPage(1); }} options={ROLES.map((r) => ({ ...r, count: r.value === "tous" ? undefined : data?.counts[r.value] }))} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Nom, e-mail, téléphone, restaurant…" className="sm:w-96" />
          <Select value={status} onChange={(e) => { setStatus(e.target.value as UserStatusFilter); setPage(1); }} className="sm:w-64">
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}{s.value === "verrouilles" && data?.counts.locked ? ` (${data.counts.locked})` : ""}</option>)}
          </Select>
        </div>
      </div>

      {error && !data ? <LoadError error={error} onRetry={reload} /> : (
        <Card className="overflow-hidden">
          {!data ? <div className="space-y-3 p-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-11" />)}</div> : (
            <>
              <DataTable
                rows={data.items} rowKey={(u) => u.id}
                empty={<EmptyState icon={<UsersRound size={20} />} title="Aucun compte" text="Aucun compte ne correspond à ces filtres." />}
                columns={[
                  { key: "name", header: "Utilisateur", cell: (u) => (
                    <div className="min-w-0"><p className="font-semibold text-ink">{u.name}</p><p className="truncate text-xs text-muted">{u.email}{u.phone && ` · ${u.phone}`}</p></div>
                  ) },
                  { key: "role", header: "Rôle", cell: (u) => <Badge tone={u.role === "super_admin" ? "navy" : "neutral"} size="sm">{roleName[u.role]}</Badge> },
                  { key: "restaurant", header: "Restaurant", cell: (u) => u.restaurant
                    ? <Link href={`/admin/restaurants/${u.restaurant.id}`} className="text-ink-2 hover:text-brand-700 hover:underline">{u.restaurant.name}</Link>
                    : <span className="text-xs text-muted">All-In-Tech</span> },
                  { key: "status", header: "Statut", cell: (u) => <Status u={u} /> },
                  { key: "seen", header: "Dernière connexion", cell: (u) => <span className="text-ink-2">{u.lastSeenAt ? timeAgo(u.lastSeenAt) : "Jamais"}</span> },
                  { key: "actions", header: "", align: "right", cell: (u) => (
                    <div className="flex justify-end gap-1">
                      {u.role !== "super_admin" && <Button size="xs" variant="ghost" onClick={() => setEditing(u)} aria-label={`Modifier ${u.name}`}><Pencil size={14} /></Button>}
                      <UserActions user={u} onChanged={changed} />
                    </div>
                  ) },
                ]}
                mobile={(u) => (
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">{u.name} <span className="text-xs font-normal text-muted">· {roleName[u.role]}</span></p>
                      <p className="truncate text-xs text-muted">{u.email}</p>
                      <p className="mt-1 text-xs text-ink-2">{u.restaurant?.name ?? "All-In-Tech"} · {u.lastSeenAt ? timeAgo(u.lastSeenAt) : "jamais connecté"}</p>
                      <div className="mt-1.5"><Status u={u} /></div>
                    </div>
                    <UserActions user={u} onChanged={changed} />
                  </div>
                )}
              />
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )}
        </Card>
      )}

      <EditUserModal user={editing} onClose={() => setEditing(null)} onDone={changed} />
      <CreateAdminModal open={creating} onClose={() => setCreating(false)} onDone={changed} />
    </>
  );
}

function Status({ u }: { u: AdminUser }) {
  return (
    <div className="flex flex-wrap gap-1">
      {u.active ? <Badge tone="ok" size="sm" dot>Actif</Badge> : <Badge tone="bad" size="sm" dot>Désactivé</Badge>}
      {u.locked && <Badge tone="warn" size="sm">Verrouillé</Badge>}
      {u.mustChangePassword && <Badge tone="info" size="sm">Mot de passe temporaire</Badge>}
      {u.role === "super_admin" && (u.mfaEnabled
        ? <Badge tone="ok" size="sm"><ShieldCheck size={11} /> 2FA</Badge>
        : <Badge tone="warn" size="sm">2FA à configurer</Badge>)}
      {u.restaurant?.archivedAt && <Badge size="sm">Restaurant archivé</Badge>}
    </div>
  );
}

function EditUserModal({ user, onClose, onDone }: { user: AdminUser | null; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "manager" as Exclude<Role, "super_admin"> });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user && user.role !== "super_admin") setForm({ name: user.name, email: user.email, phone: user.phone, role: user.role });
  }, [user]);
  if (!user) return null;
  const save = async () => {
    setBusy(true);
    const changes = Object.fromEntries(Object.entries(form).filter(([k, v]) => v !== user[k as keyof AdminUser]));
    try { if (Object.keys(changes).length) await updateUser(user.id, changes); toast.success("Compte modifié"); onDone(); onClose(); }
    catch (e) { toast.error("Modification impossible", { text: errorMessage(e) }); }
    finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} icon={<Pencil size={20} />} title={`Modifier ${user.name}`} description={user.restaurant ? `Membre de ${user.restaurant.name}` : undefined}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={busy} onClick={() => void save()}>Enregistrer</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom" className="sm:col-span-2"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="E-mail (identifiant)"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Téléphone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <Field label="Rôle" className="sm:col-span-2" hint="Un restaurant garde toujours au moins un gérant actif.">
          <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as typeof form.role })}>
            {(["gerant", "manager", "caissier", "cuisine"] as const).map((r) => <option key={r} value={r}>{roleName[r]}</option>)}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

function CreateAdminModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ email: string; password: string } | null>(null);
  const close = () => { setForm({ name: "", email: "", phone: "" }); setResult(null); onClose(); };
  return (
    <Modal open={open} onClose={close} icon={<ShieldPlus size={20} />}
      title={result ? "Super-admin créé" : "Nouveau super-admin"}
      description={result ? "Communiquez ce mot de passe temporaire en main propre. Il ne sera plus affiché." : "Un super-admin a accès à TOUS les restaurants. À sa première connexion, il changera son mot de passe et configurera sa double authentification."}
      footer={result ? <Button onClick={close}>C&apos;est noté</Button> : <><Button variant="secondary" onClick={close}>Annuler</Button>
        <Button loading={busy} disabled={form.name.trim().length < 2 || !form.email.includes("@")} onClick={async () => {
          setBusy(true);
          try { const r = await createAdmin(form); setResult({ email: r.user.email, password: r.temporaryPassword }); onDone(); }
          catch (e) { toast.error("Création impossible", { text: errorMessage(e) }); }
          finally { setBusy(false); }
        }}>Créer le compte</Button></>}>
      {result ? (
        <div className="space-y-2">
          <p className="text-sm text-muted">Identifiant : <strong className="text-ink">{result.email}</strong></p>
          <div className="flex items-center gap-2 rounded-xl bg-canvas p-4">
            <code className="flex-1 text-center font-mono text-xl font-bold tracking-wider text-ink">{result.password}</code>
            <Button variant="secondary" size="sm" onClick={() => { void navigator.clipboard?.writeText(result.password); toast.success("Copié"); }}><Copy size={15} /> Copier</Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          <Field label="Nom complet"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="E-mail"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Téléphone (facultatif)"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        </div>
      )}
    </Modal>
  );
}
