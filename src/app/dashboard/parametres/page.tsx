"use client";

import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Button, Card, Field, Input, Switch } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { useServio } from "@/lib/store";
import { useOrigin } from "@/lib/qr";
import { cn } from "@/lib/utils";

const COLORS = ["#ff5b1f", "#e11d48", "#16a34a", "#0f766e", "#2563eb", "#7c3aed", "#ca8a04", "#14120f"];

export default function SettingsPage() {
  const { restaurant, updateRestaurant, resetDemo } = useServio();
  const origin = useOrigin();
  const [form, setForm] = useState(restaurant);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => { setForm((f) => ({ ...f, [k]: v })); setSaved(false); };
  const dirty = JSON.stringify(form) !== JSON.stringify(restaurant);

  const save = () => { updateRestaurant({ ...form, slug: slugify(form.slug || form.name) }); setSaved(true); };

  return (
    <div className="animate-in max-w-3xl">
      <PageHeader
        title="Paramètres"
        subtitle="Informations du restaurant et options du mini-site."
        actions={<Button onClick={save} disabled={!dirty}>{saved && !dirty ? <><Check size={16} /> Enregistré</> : "Enregistrer"}</Button>}
      />

      <Section title="Restaurant" text="Ces informations apparaissent en haut du mini-site et sur les cartes QR.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom du restaurant"><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Slogan"><Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
          <Field label="Téléphone"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="Adresse"><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>
          <Field label="Horaires"><Input value={form.openingHours} onChange={(e) => set("openingHours", e.target.value)} /></Field>
          <Field label="Lien du mini-site" hint={`${origin}/r/${slugify(form.slug || form.name)}`}>
            <div className="flex items-center rounded-xl border border-line bg-surface focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
              <span className="pl-3.5 text-sm text-muted">/r/</span>
              <input className="h-10 flex-1 bg-transparent pr-3.5 text-sm focus:outline-none" value={form.slug} onChange={(e) => set("slug", e.target.value)} />
            </div>
          </Field>
        </div>
        <div className="mt-5">
          <p className="mb-2 text-[13px] font-medium text-ink-2">Couleur de la marque</p>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button key={c} onClick={() => set("logoColor", c)} className={cn("grid h-9 w-9 place-items-center rounded-full ring-offset-2 transition", form.logoColor === c && "ring-2 ring-ink")} style={{ background: c }} aria-label={c}>
                {form.logoColor === c && <Check size={15} className="text-white" />}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Commande à distance" text="Options du mini-site partagé aux clients (WhatsApp, réseaux sociaux).">
        <Row title="À emporter" text="Le client commande et passe récupérer."><Switch checked={form.acceptsTakeaway} onChange={(v) => set("acceptsTakeaway", v)} /></Row>
        <Row title="Livraison" text="Le client donne son adresse, vous livrez."><Switch checked={form.acceptsDelivery} onChange={(v) => set("acceptsDelivery", v)} /></Row>
        {form.acceptsDelivery && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Frais de livraison (F)"><Input type="number" min={0} value={form.deliveryFee} onChange={(e) => set("deliveryFee", Number(e.target.value))} /></Field>
            <Field label="Commande minimum livraison (F)"><Input type="number" min={0} value={form.minDeliveryOrder} onChange={(e) => set("minDeliveryOrder", Number(e.target.value))} /></Field>
          </div>
        )}
      </Section>

      <Section title="Démo" text="Remet les données d'exemple (stock, menu, tables, commandes).">
        <Button variant="secondary" onClick={() => { if (confirm("Réinitialiser toutes les données de démo ?")) { resetDemo(); setForm(useServio.getState().restaurant); } }}>
          <RotateCcw size={15} /> Réinitialiser la démo
        </Button>
      </Section>
    </div>
  );
}

function Section({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <Card className="mb-4 p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-5 mt-0.5 text-sm text-muted">{text}</p>
      {children}
    </Card>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line py-3.5 first:border-0 first:pt-0">
      <div><p className="text-sm font-medium">{title}</p><p className="text-xs text-muted">{text}</p></div>
      {children}
    </div>
  );
}

function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
