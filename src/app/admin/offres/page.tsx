"use client";

import { useState } from "react";
import { Layers, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Badge, Button, Card, Checkbox, Field, Input, Modal, PageHeader, PageSkeleton, Textarea, toast } from "@/components/ui";
import { LoadError, useLoad } from "@/components/admin/shared";
import { errorMessage } from "@/lib/api/client";
import { listPlans, updatePlan, type AdminPlan } from "@/lib/services/admin";
import { cn, fcfa } from "@/lib/utils";

/** Offres et tarifs : prix, limites et contenu, appliqués aux prochains paiements. */
export default function AdminPlansPage() {
  const { data, error, reload } = useLoad(listPlans, []);
  const [editing, setEditing] = useState<AdminPlan | null>(null);

  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton kpis={3} />;

  return (
    <>
      <PageHeader
        title="Offres & tarifs"
        subtitle="Les prix s'appliquent aux prochains paiements validés et à ce que voient les gérants dans leur page Abonnement. Une période déjà payée n'est pas modifiée."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {data.map((p) => (
          <Card key={p.id} className={cn("flex flex-col p-5", p.highlighted && "ring-2 ring-brand/40", !p.active && "opacity-70")}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">{p.name} {p.highlighted && <Star size={15} className="fill-brand text-brand" />}</p>
                <p className="mt-0.5 text-sm text-muted">{p.description}</p>
              </div>
              {p.active ? <Badge tone="ok" size="sm">Proposée</Badge> : <Badge size="sm">Retirée</Badge>}
            </div>
            <p className="mt-4 font-display text-3xl font-extrabold tabular text-ink">{fcfa(p.monthlyPrice)}<span className="text-sm font-semibold text-muted"> / mois</span></p>
            <p className="text-sm text-muted">{fcfa(p.yearlyPrice)} / an</p>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {([["Comptes", p.maxUsers], ["Tables", p.maxTables], ["Plats", p.maxDishes]] as const).map(([l, v]) => (
                <div key={l} className="rounded-xl bg-canvas py-2"><dt className="text-[11px] text-muted">{l}</dt><dd className="font-semibold tabular text-ink">{v ?? "Illimité"}</dd></div>
              ))}
            </dl>
            <ul className="mt-4 flex-1 space-y-1.5 text-sm text-ink-2">{p.features.map((f) => <li key={f}>• {f}</li>)}</ul>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
              <span className="text-xs text-muted">{p.subscribers ?? 0} restaurant(s) sur cette offre</span>
              <Button size="sm" variant="secondary" onClick={() => setEditing(p)}><Pencil size={14} /> Modifier</Button>
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">La page d&apos;accueil publique affiche ses propres prix (texte du site) : pensez à la mettre à jour si vous changez un tarif.</p>
      {editing && <PlanModal plan={editing} onClose={() => setEditing(null)} onDone={reload} />}
    </>
  );
}

function PlanModal({ plan, onClose, onDone }: { plan: AdminPlan; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ ...plan, features: [...plan.features] });
  const [busy, setBusy] = useState(false);
  const limit = (v: number | null) => (v === null ? "" : String(v));
  const parseLimit = (s: string) => (s.trim() === "" ? null : Math.max(1, Math.round(Number(s) || 0)));

  const save = async () => {
    setBusy(true);
    try {
      await updatePlan(plan.id, {
        name: f.name, description: f.description, monthlyPrice: f.monthlyPrice, yearlyPrice: f.yearlyPrice,
        maxUsers: f.maxUsers, maxTables: f.maxTables, maxDishes: f.maxDishes, highlighted: f.highlighted, active: f.active,
        features: f.features.map((x) => x.trim()).filter(Boolean),
      });
      toast.success(`Offre ${f.name} enregistrée`);
      onDone(); onClose();
    } catch (e) { toast.error("Enregistrement impossible", { text: errorMessage(e) }); }
    finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} size="lg" icon={<Layers size={20} />} title={`Modifier l'offre ${plan.name}`}
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={busy} onClick={() => void save()}>Enregistrer</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom affiché"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Description"><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="Prix mensuel (FCFA)"><Input type="number" min={0} step={500} value={f.monthlyPrice} onChange={(e) => setF({ ...f, monthlyPrice: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></Field>
        <Field label="Prix annuel (FCFA)" hint={`Soit ${fcfa(Math.round(f.yearlyPrice / 12))} / mois`}><Input type="number" min={0} step={1000} value={f.yearlyPrice} onChange={(e) => setF({ ...f, yearlyPrice: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></Field>
        <div className="grid grid-cols-3 gap-3 sm:col-span-2">
          <Field label="Comptes max" hint="Vide = illimité"><Input type="number" min={1} value={limit(f.maxUsers)} onChange={(e) => setF({ ...f, maxUsers: parseLimit(e.target.value) })} /></Field>
          <Field label="Tables max"><Input type="number" min={1} value={limit(f.maxTables)} onChange={(e) => setF({ ...f, maxTables: parseLimit(e.target.value) })} /></Field>
          <Field label="Plats max"><Input type="number" min={1} value={limit(f.maxDishes)} onChange={(e) => setF({ ...f, maxDishes: parseLimit(e.target.value) })} /></Field>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <p className="text-[13px] font-semibold text-ink-2">Contenu de l&apos;offre</p>
          {f.features.map((x, i) => (
            <div key={i} className="flex gap-2">
              <Textarea rows={1} value={x} onChange={(e) => setF({ ...f, features: f.features.map((y, j) => (j === i ? e.target.value : y)) })} className="min-h-10" />
              <Button variant="ghost" size="sm" aria-label="Retirer" onClick={() => setF({ ...f, features: f.features.filter((_, j) => j !== i) })}><Trash2 size={15} /></Button>
            </div>
          ))}
          {f.features.length < 20 && <Button variant="secondary" size="sm" onClick={() => setF({ ...f, features: [...f.features, ""] })}><Plus size={14} /> Ajouter une ligne</Button>}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Checkbox checked={f.highlighted} onChange={(v) => setF({ ...f, highlighted: v })} label="Mettre en avant (« Recommandée »)" />
          <Checkbox checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Proposée aux restaurants" description="Décochée : plus proposée aux nouveaux paiements ; les restaurants déjà sur cette offre la gardent." />
        </div>
      </div>
    </Modal>
  );
}
