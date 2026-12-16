"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Archive, ArchiveRestore, CalendarPlus, Coins, ExternalLink, Eye, Layers, Pause, Pencil, Play, ReceiptText, ScrollText, Store, UsersRound,
} from "lucide-react";
import {
  ActionMenu, Badge, Button, Card, CardHeader, EmptyState, Field, Input, Modal, PageHeader, PageSkeleton, Segmented, Select, StatCard, toast,
} from "@/components/ui";
import { ActivateModal } from "@/components/admin/activate-modal";
import { ReasonModal } from "@/components/admin/reason-modal";
import { UserActions } from "@/components/admin/user-actions";
import { LoadError, OtpInput, StateBadge, dateOnly, dateTime, methodName, planName, relativeDays, roleName, useAdminBadges, useLoad } from "@/components/admin/shared";
import { errorMessage } from "@/lib/api/client";
import { roleHome } from "@/lib/auth/roles";
import {
  archiveRestaurant, cancelInvoice, changeRestaurantPlan, extendRestaurant, getRestaurant, reactivateRestaurant, restoreRestaurant,
  startSupportSession, suspendRestaurant, updateRestaurant, type AdminInvoice, type RestaurantDetail,
} from "@/lib/services/admin";
import { enterSupport } from "@/lib/services/auth";
import type { BillingCycle, PlanId } from "@/lib/types";
import { cn, fcfa, timeAgo } from "@/lib/utils";

type Dialog = null | "activate" | "extend" | "plan" | "edit" | "support" | "suspend" | "archive";

export default function AdminRestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useLoad(() => getRestaurant(id), [id]);
  const [dialog, setDialog] = useState<Dialog>(null);
  const refreshBadges = useAdminBadges((s) => s.refresh);
  const changed = () => { void reload(); void refreshBadges(); };

  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;

  const { restaurant: r, subscription: sub, state } = data;
  const archived = state === "archive";

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); changed(); } catch (e) { toast.error("Action impossible", { text: errorMessage(e) }); }
  };

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Restaurants", href: "/admin/restaurants" }, { label: r.name }]}
        title={<span className="inline-flex flex-wrap items-center gap-3">{r.name} <StateBadge state={state} /></span>}
        subtitle={`${r.type} · ${r.city} · inscrit le ${dateOnly(r.createdAt)}`}
        actions={
          <>
            {!archived && <Button onClick={() => setDialog("activate")}><Coins size={16} /> Valider un paiement</Button>}
            <Button variant="secondary" onClick={() => setDialog("support")}><Eye size={16} /> Voir son espace</Button>
            <ActionMenu items={[
              ...(!archived ? [
                { label: "Prolonger l'essai / la période", icon: <CalendarPlus size={15} />, onClick: () => setDialog("extend") },
                { label: "Corriger l'offre", icon: <Layers size={15} />, onClick: () => setDialog("plan"), disabled: sub?.status !== "actif" },
                { label: "Modifier les informations", icon: <Pencil size={15} />, onClick: () => setDialog("edit") },
                sub?.status === "suspendu"
                  ? { label: "Lever la suspension", icon: <Play size={15} />, onClick: () => void act(() => reactivateRestaurant(r.id), "Suspension levée") }
                  : { label: "Suspendre", icon: <Pause size={15} />, onClick: () => setDialog("suspend"), danger: true },
              ] : []),
              { label: "Voir le mini-site", icon: <ExternalLink size={15} />, onClick: () => window.open(`/r/${r.slug}`, "_blank") },
              "sep" as const,
              archived
                ? { label: "Sortir des archives", icon: <ArchiveRestore size={15} />, onClick: () => void act(() => restoreRestaurant(r.id), "Restaurant restauré (suspendu)") }
                : { label: "Archiver", icon: <Archive size={15} />, onClick: () => setDialog("archive"), danger: true },
            ]} />
          </>
        }
      />

      {sub?.requestedPlanId && !archived && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-brand/25 bg-brand-50/60 p-4 sm:flex-row sm:items-center">
          <Coins size={20} className="shrink-0 text-brand-700" />
          <p className="flex-1 text-sm text-ink-2">
            Le gérant a choisi l&apos;offre <strong>{planName[sub.requestedPlanId]}</strong> ({sub.requestedCycle ?? "mensuel"}){sub.requestedAt && `, ${timeAgo(sub.requestedAt)}`}. Dès que vous avez reçu le paiement, validez-le.
          </p>
          <Button size="sm" onClick={() => setDialog("activate")}>Valider le paiement</Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="navy" label="Abonnement" icon={Layers}
          value={sub?.plan ? `${sub.plan.name}` : sub?.status === "essai" ? "Essai gratuit" : "—"}
          hint={sub ? `${sub.status === "essai" ? "fin de l'essai" : "échéance"} ${dateOnly(sub.renewsAt)} (${relativeDays(sub.renewsAt)})` : undefined} />
        <StatCard label="Commandes (30 j)" value={data.activity.orders30d} icon={ReceiptText} hint={`${data.counts.orders} au total`} />
        <StatCard label="Ventes (30 j)" value={fcfa(data.activity.revenue30d)} icon={Coins} />
        <StatCard label="Dernière commande" value={data.activity.lastOrderAt ? timeAgo(data.activity.lastOrderAt) : "Aucune"} icon={Store}
          hint={`${data.counts.dishes} plats · ${data.counts.tables} tables · ${data.counts.stockItems} articles de stock`} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <Card>
          <CardHeader title="Informations" icon={<Store size={18} />} action={!archived && <Button variant="ghost" size="sm" onClick={() => setDialog("edit")}><Pencil size={14} /> Modifier</Button>} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 p-5 text-sm">
            <Info label="Lien public" value={<a href={`/r/${r.slug}`} target="_blank" rel="noreferrer" className="font-medium text-brand-700 hover:underline">/r/{r.slug}</a>} />
            <Info label="Téléphone" value={r.phone || "—"} />
            <Info label="Adresse" value={[r.address, r.city].filter(Boolean).join(", ") || "—"} />
            <Info label="Service" value={r.isOpen ? <Badge tone="ok" size="sm">Ouvert</Badge> : <Badge size="sm">Fermé</Badge>} />
            <Info label="Début" value={sub ? dateOnly(sub.startedAt) : "—"} />
            {sub?.cycle && sub.planId && <Info label="Facturation" value={sub.cycle === "annuel" ? "Annuelle" : "Mensuelle"} />}
            {r.archivedAt && <Info label="Archivé le" value={dateOnly(r.archivedAt)} />}
          </dl>
        </Card>

        <Card>
          <CardHeader title="Équipe" subtitle={`${data.team.length} compte(s)`} icon={<UsersRound size={18} />} />
          <ul className="divide-y divide-line pt-3">
            {data.team.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                    {u.name} <Badge size="sm" tone={u.role === "gerant" ? "navy" : "neutral"}>{roleName[u.role]}</Badge>
                    {!u.active && <Badge size="sm" tone="bad">Désactivé</Badge>}
                    {u.locked && <Badge size="sm" tone="warn">Verrouillé</Badge>}
                    {u.mustChangePassword && <Badge size="sm" tone="info">Mot de passe temporaire</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted">{u.email}{u.phone && ` · ${u.phone}`} · {u.lastSeenAt ? `vu ${timeAgo(u.lastSeenAt)}` : "jamais connecté"}</p>
                </div>
                <UserActions user={u} onChanged={changed} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <InvoicesCard invoices={data.invoices} onChanged={changed} />

      <Card className="mt-5">
        <CardHeader title="Historique" subtitle="Actions d'All-In-Tech et événements de sécurité sur ce restaurant" icon={<ScrollText size={18} />} />
        {data.audit.length === 0 ? <EmptyState compact icon={<ScrollText size={20} />} title="Aucune action enregistrée" /> : (
          <ul className="divide-y divide-line pt-3">
            {data.audit.map((a) => (
              <li key={a.id} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-40 shrink-0 text-xs text-muted">{dateTime(a.at)}</span>
                <span className="flex-1 text-sm text-ink">{a.summary}</span>
                <span className="text-xs text-ink-2">{a.actorName}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ActivateModal
        restaurant={dialog === "activate" ? { id: r.id, name: r.name, requestedPlanId: sub?.requestedPlanId, requestedCycle: sub?.requestedCycle } : null}
        onClose={() => setDialog(null)} onDone={changed}
      />
      <ExtendModal open={dialog === "extend"} detail={data} onClose={() => setDialog(null)} onDone={changed} />
      <PlanModal open={dialog === "plan"} detail={data} onClose={() => setDialog(null)} onDone={changed} />
      <EditModal open={dialog === "edit"} detail={data} onClose={() => setDialog(null)} onDone={changed} />
      <ReasonModal
        open={dialog === "suspend"} onClose={() => setDialog(null)} title={`Suspendre ${r.name} ?`} confirmLabel="Suspendre"
        text="L'équipe ne pourra plus utiliser SERVIO et le mini-site ne prendra plus de commandes, jusqu'à ce que vous leviez la suspension ou validiez un paiement. Rien n'est supprimé."
        onConfirm={(reason) => act(() => suspendRestaurant(r.id, reason), `${r.name} est suspendu`)}
      />
      <ReasonModal
        open={dialog === "archive"} onClose={() => setDialog(null)} title={`Archiver ${r.name} ?`} confirmLabel="Archiver"
        text="Pour un restaurant qui arrête : il disparaît des listes, son équipe est déconnectée et son mini-site fermé. Les données sont conservées et le restaurant peut être restauré."
        onConfirm={(reason) => act(() => archiveRestaurant(r.id, reason), `${r.name} est archivé`)}
      />
      <SupportModal
        open={dialog === "support"} name={r.name} onClose={() => setDialog(null)}
        onConfirm={async (code) => {
          const session = await startSupportSession(r.id, code);
          await enterSupport(session);
          router.push(roleHome[session.user.role]);
        }}
      />
    </>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return <><dt className="text-muted">{label}</dt><dd className="min-w-0 text-ink-2">{value}</dd></>;
}

function InvoicesCard({ invoices, onChanged }: { invoices: AdminInvoice[]; onChanged: () => void }) {
  const [cancelling, setCancelling] = useState<AdminInvoice | null>(null);
  return (
    <Card className="mt-5">
      <CardHeader title="Factures" subtitle={`${invoices.length} facture(s) · ${fcfa(invoices.filter((i) => i.status === "payee").reduce((s, i) => s + i.amount, 0))} encaissés`} icon={<ReceiptText size={18} />} />
      {invoices.length === 0 ? <EmptyState compact icon={<ReceiptText size={20} />} title="Aucune facture" text="Elles sont créées quand vous validez un paiement." /> : (
        <ul className="divide-y divide-line pt-3">
          {invoices.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
              <span className="w-36 font-mono text-xs font-semibold text-ink">{i.number}</span>
              <span className="w-28 text-muted">{dateOnly(i.paidAt ?? i.issuedAt)}</span>
              <span className="flex-1 text-ink-2">{i.plan?.name ?? planName[i.planId]} · {i.method ? methodName[i.method] : "—"}</span>
              <span className={cn("font-semibold tabular", i.status === "annulee" ? "text-muted line-through" : "text-ink")}>{fcfa(i.amount)}</span>
              {i.status === "annulee"
                ? <Badge size="sm" tone="neutral">Annulée{i.cancelReason ? ` · ${i.cancelReason}` : ""}</Badge>
                : <Button size="xs" variant="ghost" onClick={() => setCancelling(i)}>Annuler</Button>}
            </li>
          ))}
        </ul>
      )}
      <ReasonModal
        open={!!cancelling} onClose={() => setCancelling(null)} required
        title={`Annuler la facture ${cancelling?.number ?? ""} ?`} confirmLabel="Annuler la facture"
        text="À utiliser pour une saisie en double ou une erreur de montant. La facture reste visible (annulée) et sort des encaissements. La période d'abonnement n'est pas modifiée."
        onConfirm={async (reason) => {
          try { await cancelInvoice(cancelling!.id, reason ?? ""); toast.success("Facture annulée"); onChanged(); }
          catch (e) { toast.error("Annulation impossible", { text: errorMessage(e) }); }
        }}
      />
    </Card>
  );
}

function ExtendModal({ open, detail, onClose, onDone }: { open: boolean; detail: RestaurantDetail; onClose: () => void; onDone: () => void }) {
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const sub = detail.subscription;
  const from = sub && new Date(sub.renewsAt) > new Date() ? new Date(sub.renewsAt) : new Date();
  const until = new Date(from.getTime() + days * 86_400_000).toISOString();
  return (
    <Modal open={open} onClose={onClose} icon={<CalendarPlus size={20} />} title={sub?.status === "essai" ? "Prolonger l'essai gratuit" : "Prolonger la période"}
      description="Geste commercial : aucun paiement ni facture. Les jours s'ajoutent à la fin de la période en cours."
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={busy} onClick={async () => {
          setBusy(true);
          try { await extendRestaurant(detail.restaurant.id, days); toast.success(`Prolongé de ${days} jour(s)`); onDone(); onClose(); }
          catch (e) { toast.error("Prolongation impossible", { text: errorMessage(e) }); }
          finally { setBusy(false); }
        }}>Prolonger</Button></>}>
      <Segmented full value={days} onChange={setDays} options={[3, 7, 15, 30].map((d) => ({ value: d, label: `${d} jours` }))} />
      <p className="mt-4 text-sm text-muted">Nouvelle échéance : <strong className="text-ink">{dateOnly(until)}</strong></p>
    </Modal>
  );
}

function PlanModal({ open, detail, onClose, onDone }: { open: boolean; detail: RestaurantDetail; onClose: () => void; onDone: () => void }) {
  const [planId, setPlanId] = useState<PlanId>(detail.subscription?.planId ?? "pro");
  const [cycle, setCycle] = useState<BillingCycle>(detail.subscription?.cycle ?? "mensuel");
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} icon={<Layers size={20} />} title="Corriger l'offre"
      description="Pour une erreur de saisie : l'offre change sans facture et sans modifier l'échéance. Pour un nouveau paiement, utilisez « Valider un paiement »."
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={busy} onClick={async () => {
          setBusy(true);
          try { await changeRestaurantPlan(detail.restaurant.id, planId, cycle); toast.success("Offre corrigée"); onDone(); onClose(); }
          catch (e) { toast.error("Modification impossible", { text: errorMessage(e) }); }
          finally { setBusy(false); }
        }}>Enregistrer</Button></>}>
      <div className="space-y-4">
        <Field label="Offre"><Select value={planId} onChange={(e) => setPlanId(e.target.value as PlanId)}>{(["essentiel", "pro", "business"] as const).map((p) => <option key={p} value={p}>{planName[p]}</option>)}</Select></Field>
        <Field label="Facturation"><Segmented full value={cycle} onChange={setCycle} options={[{ value: "mensuel", label: "Mensuelle" }, { value: "annuel", label: "Annuelle" }]} /></Field>
      </div>
    </Modal>
  );
}

function EditModal({ open, detail, onClose, onDone }: { open: boolean; detail: RestaurantDetail; onClose: () => void; onDone: () => void }) {
  const r = detail.restaurant;
  const [form, setForm] = useState({ name: r.name, slug: r.slug, city: r.city, phone: r.phone, address: r.address });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <Modal open={open} onClose={onClose} icon={<Pencil size={20} />} title="Modifier les informations"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={busy} onClick={async () => {
          setBusy(true);
          const changes = Object.fromEntries(Object.entries(form).filter(([k, v]) => v !== r[k as keyof typeof r]));
          try { if (Object.keys(changes).length) await updateRestaurant(r.id, changes); toast.success("Informations enregistrées"); onDone(); onClose(); }
          catch (e) { toast.error("Enregistrement impossible", { text: errorMessage(e) }); }
          finally { setBusy(false); }
        }}>Enregistrer</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom" className="sm:col-span-2"><Input value={form.name} onChange={set("name")} /></Field>
        <Field label="Lien du mini-site" hint="Changer le lien casse les QR codes déjà imprimés." className="sm:col-span-2"><Input value={form.slug} onChange={set("slug")} /></Field>
        <Field label="Ville"><Input value={form.city} onChange={set("city")} /></Field>
        <Field label="Téléphone"><Input value={form.phone} onChange={set("phone")} /></Field>
        <Field label="Adresse" className="sm:col-span-2"><Input value={form.address} onChange={set("address")} /></Field>
      </div>
    </Modal>
  );
}

function SupportModal({ open, name, onClose, onConfirm }: { open: boolean; name: string; onClose: () => void; onConfirm: (code: string) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => { setCode(""); setError(null); onClose(); };
  return (
    <Modal open={open} onClose={close} icon={<Eye size={20} />} title={`Voir l'espace de ${name}`}
      description="Vous verrez le tableau de bord comme le gérant, en lecture seule, pendant 1 heure. Aucune modification n'est possible et la consultation est enregistrée dans le journal."
      footer={<><Button variant="secondary" onClick={close}>Annuler</Button>
        <Button loading={busy} disabled={code.length !== 6} onClick={async () => {
          setBusy(true); setError(null);
          try { await onConfirm(code); } catch (e) { setError(errorMessage(e)); setBusy(false); }
        }}>Ouvrir en lecture seule</Button></>}>
      <Field label="Code de votre application d'authentification" error={error ?? undefined}>
        <OtpInput value={code} onChange={setCode} autoFocus />
      </Field>
    </Modal>
  );
}
