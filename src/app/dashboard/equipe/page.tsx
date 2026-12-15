"use client";

import { useState } from "react";
import { Check, Mail, Pencil, Phone, Shield, Trash2, UserPlus, UsersRound, X } from "lucide-react";
import { Require } from "@/components/layout/require";
import {
  ActionMenu, Avatar, Badge, Button, Card, CardHeader, confirm, DataTable, EmptyState, Field, Input, Modal, PageHeader, Switch, toast,
} from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { can, roleDescription, roleLabel, type Permission } from "@/lib/auth/roles";
import { planById } from "@/lib/catalog";
import { removeMember, saveMember, updateRestaurant } from "@/lib/services/restaurant";
import { useServio } from "@/lib/store/restaurant";
import type { StaffMember } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

type StaffRole = StaffMember["role"];
const ROLES: StaffRole[] = ["gerant", "manager", "caissier", "cuisine"];
const roleTone: Record<StaffRole, "navy" | "info" | "brand" | "ok"> = { gerant: "navy", manager: "info", caissier: "brand", cuisine: "ok" };

const MATRIX: { label: string; perm: Permission }[] = [
  { label: "Tableau de bord", perm: "dashboard.view" },
  { label: "Commandes", perm: "orders.manage" },
  { label: "Caisse & encaissement", perm: "pos.use" },
  { label: "Écran cuisine", perm: "kitchen.use" },
  { label: "Stock", perm: "stock.manage" },
  { label: "Menu & recettes", perm: "menu.manage" },
  { label: "Tables & QR codes", perm: "tables.manage" },
  { label: "Rapports", perm: "reports.view" },
  { label: "Équipe", perm: "team.manage" },
  { label: "Paramètres & abonnement", perm: "subscription.manage" },
];

export default function TeamPage() {
  return <Require perm="team.manage"><Team /></Require>;
}

function Team() {
  const team = useServio((s) => s.team);
  const restaurant = useServio((s) => s.restaurant);
  const subscription = useServio((s) => s.subscription);
  const [editing, setEditing] = useState<StaffMember | "new" | null>(null);
  // NB : en mode API, les limites viendront de GET /subscription
  const limit = planById(subscription.planId)?.limits.users ?? null;
  const activeCount = team.filter((m) => m.active).length;

  const toggleActive = async (m: StaffMember) => {
    if (m.active && !(await confirm({ title: `Désactiver ${m.name} ?`, text: "Cette personne ne pourra plus se connecter. Vous pourrez la réactiver à tout moment.", confirmLabel: "Désactiver" }))) return;
    try { await saveMember({ ...m, active: !m.active }); toast.success(m.active ? "Accès désactivé" : "Accès réactivé", { text: m.name }); }
    catch (e) { toast.error("Modification impossible", { text: errorMessage(e) }); }
  };
  const remove = async (m: StaffMember) => {
    if (!(await confirm({ title: `Retirer ${m.name} de l'équipe ?`, text: "Son compte sera supprimé. L'historique de ses actions reste conservé.", confirmLabel: "Retirer" }))) return;
    try { await removeMember(m.id); toast.success("Membre retiré"); } catch (e) { toast.error("Suppression impossible", { text: errorMessage(e) }); }
  };
  const toggleTables = async (v: boolean) => {
    try { await updateRestaurant({ managerCanManageTables: v }); toast.success(v ? "Les managers peuvent gérer les tables" : "Tables réservées au gérant"); }
    catch (e) { toast.error("Modification impossible", { text: errorMessage(e) }); }
  };

  return (
    <div>
      <PageHeader
        title="Équipe & utilisateurs"
        subtitle="Invitez votre personnel et donnez à chacun l'accès dont il a besoin, rien de plus."
        actions={<Button onClick={() => setEditing("new")} disabled={limit !== null && activeCount >= limit}><UserPlus size={17} /> Ajouter un membre</Button>}
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title={`${team.length} membre${team.length > 1 ? "s" : ""}`}
            subtitle={limit !== null ? `${activeCount} actif(s) sur ${limit} inclus dans votre offre` : `${activeCount} actif(s) · utilisateurs illimités`}
          />
          <div className="mt-3">
            <DataTable
              rows={team}
              rowKey={(m) => m.id}
              rowClassName={(m) => (m.active ? undefined : "opacity-55")}
              empty={<EmptyState icon={<UsersRound size={22} />} title="Aucun membre" text="Ajoutez vos caissiers, cuisiniers et managers." />}
              columns={[
                { key: "n", header: "Membre", cell: (m) => <div className="flex items-center gap-3"><Avatar name={m.name} size="sm" /><div><p className="font-semibold">{m.name}</p><p className="text-xs text-muted">{m.email}</p></div></div> },
                { key: "r", header: "Rôle", cell: (m) => <Badge tone={roleTone[m.role]}>{roleLabel[m.role]}</Badge> },
                { key: "p", header: "Téléphone", cell: (m) => <span className="text-muted tabular">{m.phone}</span> },
                { key: "s", header: "Activité", cell: (m) => m.active ? <span className="text-sm text-muted">{m.lastSeenAt ? timeAgo(m.lastSeenAt) : "jamais connecté"}</span> : <Badge>Désactivé</Badge> },
                { key: "a", header: <span className="sr-only">Actions</span>, align: "right", cell: (m) => <MemberMenu m={m} onEdit={() => setEditing(m)} onToggle={() => toggleActive(m)} onRemove={() => remove(m)} /> },
              ]}
              mobile={(m) => (
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{m.name}</p>
                    <p className="truncate text-xs text-muted">{m.active ? (m.lastSeenAt ? timeAgo(m.lastSeenAt) : "jamais connecté") : "Désactivé"}</p>
                  </div>
                  <Badge tone={roleTone[m.role]}>{roleLabel[m.role]}</Badge>
                  <MemberMenu m={m} onEdit={() => setEditing(m)} onToggle={() => toggleActive(m)} onRemove={() => remove(m)} />
                </div>
              )}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Autorisations" subtitle="Ce que chaque rôle peut faire" icon={<Shield size={17} />} />
          <div className="p-5">
            <div className="overflow-hidden rounded-xl border border-line">
              <table className="w-full text-xs">
                <thead><tr className="bg-canvas text-muted">
                  <th className="px-3 py-2 text-left font-semibold">Accès</th>
                  {ROLES.map((r) => <th key={r} className="px-1 py-2 font-semibold">{roleLabel[r].slice(0, 5)}.</th>)}
                </tr></thead>
                <tbody className="divide-y divide-line">
                  {MATRIX.map((row) => (
                    <tr key={row.perm}>
                      <td className="px-3 py-2 font-medium text-ink-2">{row.label}</td>
                      {ROLES.map((r) => (
                        <td key={r} className="py-2 text-center">
                          {can(r, row.perm, restaurant) ? <Check size={15} className="mx-auto text-ok" /> : <X size={14} className="mx-auto text-subtle" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-canvas p-3.5">
              <span><span className="block text-sm font-semibold">Managers : gestion des tables</span><span className="block text-xs text-muted">Créer, modifier et imprimer les QR codes</span></span>
              <Switch checked={restaurant.managerCanManageTables} onChange={toggleTables} />
            </label>
          </div>
        </Card>
      </div>

      {editing && <MemberModal key={editing === "new" ? "new" : editing.id} member={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function MemberMenu({ m, onEdit, onToggle, onRemove }: { m: StaffMember; onEdit: () => void; onToggle: () => void; onRemove: () => void }) {
  const self = m.role === "gerant";
  return (
    <ActionMenu items={[
      { label: "Modifier", icon: <Pencil size={15} />, onClick: onEdit },
      { label: m.active ? "Désactiver l'accès" : "Réactiver l'accès", icon: <Shield size={15} />, onClick: onToggle, disabled: self },
      "sep",
      { label: "Retirer de l'équipe", icon: <Trash2 size={15} />, onClick: onRemove, danger: true, disabled: self },
    ]} />
  );
}

function MemberModal({ member, onClose }: { member: StaffMember | "new"; onClose: () => void }) {
  const base = member === "new" ? null : member;
  const [form, setForm] = useState({ name: base?.name ?? "", email: base?.email ?? "", phone: base?.phone ?? "", role: base?.role ?? ("caissier" as StaffRole), active: base?.active ?? true });
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const errors = touched ? { name: !form.name.trim() ? "Nom obligatoire." : undefined, email: !emailOk ? "Email invalide." : undefined } : {};

  const save = async () => {
    setTouched(true);
    if (!form.name.trim() || !emailOk) return;
    setBusy(true);
    try {
      await saveMember({ ...form, id: base?.id, lastSeenAt: base?.lastSeenAt });
      toast.success(base ? "Membre mis à jour" : "Invitation envoyée", { text: base ? form.name : `${form.name} recevra ses accès par email.` });
      onClose();
    } catch (e) { toast.error("Enregistrement impossible", { text: errorMessage(e) }); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} size="lg" icon={<UserPlus size={20} />} title={base ? "Modifier le membre" : "Ajouter un membre"} description={base ? undefined : "Un email d'invitation lui sera envoyé pour créer son mot de passe."}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={busy} onClick={save}>{base ? "Enregistrer" : "Envoyer l'invitation"}</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Nom complet" required error={errors.name}><Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Aminata Fall" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" required error={errors.email}>
            <div className="relative"><Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" /><Input type="email" className="pl-10" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nom@restaurant.sn" /></div>
          </Field>
          <Field label="Téléphone">
            <div className="relative"><Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" /><Input inputMode="tel" className="pl-10" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="77 123 45 67" /></div>
          </Field>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-2">Rôle</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {ROLES.filter((r) => r !== "gerant" || base?.role === "gerant").map((r) => (
              <button type="button" key={r} onClick={() => setForm({ ...form, role: r })} disabled={base?.role === "gerant"}
                className={cn("rounded-2xl border-2 p-3.5 text-left transition", form.role === r ? "border-brand bg-brand-50/50" : "border-line hover:border-navy/20")}>
                <span className="flex items-center justify-between"><span className="text-sm font-bold">{roleLabel[r]}</span>{form.role === r && <Check size={16} className="text-brand-700" />}</span>
                <span className="mt-1 block text-xs text-muted">{roleDescription[r]}</span>
              </button>
            ))}
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
