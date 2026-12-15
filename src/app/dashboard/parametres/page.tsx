"use client";

import { useState } from "react";
import { Check, RotateCcw, Save, Volume2 } from "lucide-react";
import { Require } from "@/components/layout/require";
import { Button, confirm, Field, Input, PageHeader, Section, SettingRow, Stepper, Switch, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { IS_MOCK } from "@/lib/config";
import { playChime, usePrefs } from "@/lib/prefs";
import { useOrigin } from "@/lib/qr";
import { resetDemo, updateRestaurant } from "@/lib/services/restaurant";
import { useServio } from "@/lib/store/restaurant";
import { cn, slugify } from "@/lib/utils";

const COLORS = ["#ff851b", "#10264f", "#2f5fb3", "#17a398", "#12a150", "#dc2f45", "#7a4fd1", "#c95f05"];

export default function SettingsPage() {
  return <Require perm="settings.manage"><Settings /></Require>;
}

function Settings() {
  const restaurant = useServio((s) => s.restaurant);
  const origin = useOrigin();
  const prefs = usePrefs();
  const [form, setForm] = useState(restaurant);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = JSON.stringify(form) !== JSON.stringify(restaurant);

  const save = async () => {
    if (!form.name.trim()) { toast.error("Le nom du restaurant est obligatoire"); return; }
    setBusy(true);
    try { await updateRestaurant({ ...form, slug: slugify(form.slug || form.name) }); toast.success("Paramètres enregistrés"); }
    catch (e) { toast.error("Enregistrement impossible", { text: errorMessage(e) }); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Paramètres du restaurant"
        subtitle="Informations publiques, commande à distance et préférences de service."
        actions={<Button onClick={save} disabled={!dirty} loading={busy} variant={dirty ? "primary" : "secondary"}>{dirty ? <><Save size={16} /> Enregistrer</> : <><Check size={16} /> À jour</>}</Button>}
      />

      <div className="space-y-4">
        <Section title="Restaurant" text="Ces informations apparaissent sur le mini-site, le menu QR et les cartes de table.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom du restaurant" required><Input value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Slogan"><Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
            <Field label="Téléphone"><Input inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Ville"><Input value={form.city} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field label="Adresse" className="sm:col-span-2"><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>
            <Field label="Horaires d'ouverture"><Input value={form.openingHours} onChange={(e) => set("openingHours", e.target.value)} /></Field>
            <Field label="Lien du mini-site" hint={<span className="break-all">{origin}/r/{slugify(form.slug || form.name)}</span>}>
              <div className="flex items-center rounded-xl border border-line bg-surface transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/12">
                <span className="pl-3.5 text-sm text-muted">/r/</span>
                <input className="h-11 flex-1 bg-transparent pr-3.5 text-[15px] focus:outline-none sm:h-10 sm:text-sm" value={form.slug} onChange={(e) => set("slug", e.target.value)} />
              </div>
            </Field>
          </div>
          <div className="mt-5">
            <p className="mb-2 text-[13px] font-semibold text-ink-2">Couleur de votre marque</p>
            <div className="flex flex-wrap gap-2.5">
              {COLORS.map((c) => (
                <button key={c} onClick={() => set("logoColor", c)} className={cn("grid h-10 w-10 place-items-center rounded-full ring-offset-2 transition hover:scale-105", form.logoColor === c && "ring-2 ring-navy")} style={{ background: c }} aria-label={`Couleur ${c}`}>
                  {form.logoColor === c && <Check size={16} className="text-white" />}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Commande à distance" text="Options du mini-site partagé à vos clients. Le paiement se fait à la réception.">
          <SettingRow title="À emporter" text="Le client commande puis passe récupérer."><Switch checked={form.acceptsTakeaway} onChange={(v) => set("acceptsTakeaway", v)} /></SettingRow>
          <SettingRow title="Livraison" text="Le client indique son adresse, vous livrez."><Switch checked={form.acceptsDelivery} onChange={(v) => set("acceptsDelivery", v)} /></SettingRow>
          {form.acceptsDelivery && (
            <div className="mt-2 grid gap-4 border-t border-line pt-4 sm:grid-cols-2 animate-in">
              <Field label="Frais de livraison (F)"><Input type="number" min={0} inputMode="numeric" value={form.deliveryFee} onChange={(e) => set("deliveryFee", Number(e.target.value))} /></Field>
              <Field label="Commande minimum en livraison (F)"><Input type="number" min={0} inputMode="numeric" value={form.minDeliveryOrder} onChange={(e) => set("minDeliveryOrder", Number(e.target.value))} /></Field>
            </div>
          )}
        </Section>

        <Section title="Service" text="Réglages des écrans de commande et de cuisine.">
          <SettingRow title="Signaler une commande en retard après" text="Elle passe en rouge en cuisine et dans les commandes.">
            <div className="flex items-center gap-2"><Stepper size="sm" value={form.lateAfterMinutes} onChange={(v) => set("lateAfterMinutes", v)} min={5} max={90} step={5} /><span className="text-sm text-muted">min</span></div>
          </SettingRow>
          <SettingRow title="Son des nouvelles commandes" text="Sur cet appareil uniquement.">
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => playChime("new")} disabled={!prefs.soundEnabled}><Volume2 size={15} /> Tester</Button>
              <Switch checked={prefs.soundEnabled} onChange={(v) => prefs.set({ soundEnabled: v })} />
            </div>
          </SettingRow>
          {prefs.soundEnabled && (
            <SettingRow title="Volume">
              <input type="range" min={0.1} max={1} step={0.1} value={prefs.soundVolume} onChange={(e) => prefs.set({ soundVolume: Number(e.target.value) })} className="w-40 accent-brand" aria-label="Volume" />
            </SettingRow>
          )}
        </Section>

        {IS_MOCK && (
          <Section title="Données de démonstration" text="Remet le restaurant d'exemple dans son état initial (stock, menu, tables, commandes).">
            <Button variant="secondary" onClick={async () => {
              if (await confirm({ title: "Réinitialiser la démo ?", text: "Toutes les modifications faites sur cet appareil seront perdues.", confirmLabel: "Réinitialiser" })) {
                resetDemo(); setForm(useServio.getState().restaurant); toast.success("Démo réinitialisée");
              }
            }}><RotateCcw size={15} /> Réinitialiser la démo</Button>
          </Section>
        )}
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-20 z-30 flex justify-center px-4 md:bottom-6 lg:pl-[264px]">
          <div className="flex items-center gap-3 rounded-2xl bg-navy py-2.5 pl-5 pr-2.5 text-sm text-white shadow-pop animate-pop">
            <span>Modifications non enregistrées</span>
            <Button size="sm" variant="ghost" className="text-white/70 hover:bg-white/10 hover:text-white" onClick={() => setForm(restaurant)}>Annuler</Button>
            <Button size="sm" onClick={save} loading={busy}>Enregistrer</Button>
          </div>
        </div>
      )}
    </div>
  );
}
