"use client";

import { useState, type FormEvent } from "react";
import { Mail, Send } from "lucide-react";
import { Button, ChipGroup, Field, Input, Textarea } from "@/components/ui";
import { COMPANY } from "@/components/site/content";

const SUBJECTS = ["Démonstration", "Tarifs", "Mise en place", "Autre"] as const;
type Subject = (typeof SUBJECTS)[number];

/**
 * Aucun endpoint de contact n'existe encore côté backend : le formulaire prépare un e-mail
 * dans la messagerie du visiteur (mailto) plutôt que de simuler un envoi.
 */
export function ContactForm() {
  const [subject, setSubject] = useState<Subject>("Démonstration");
  const [form, setForm] = useState({ name: "", restaurant: "", phone: "", message: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [opened, setOpened] = useState(false);

  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "Indiquez votre nom.";
    if (form.phone.replace(/\D/g, "").length < 9) next.phone = "Numéro incomplet (9 chiffres).";
    if (form.message.trim().length < 10) next.message = "Dites-nous en un peu plus.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = [
      form.message.trim(), "",
      `Nom : ${form.name.trim()}`,
      form.restaurant.trim() ? `Restaurant : ${form.restaurant.trim()}` : null,
      `Téléphone : ${form.phone.trim()}`,
    ].filter((l) => l !== null).join("\n");
    window.location.href = `mailto:${COMPANY.email}?subject=${encodeURIComponent(`[SERVIO] ${subject}`)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  return (
    <form onSubmit={submit} noValidate className="min-w-0 rounded-[28px] border border-line bg-surface p-6 shadow-card sm:p-9">
      <h2 className="font-display text-xl font-extrabold text-navy">Votre message</h2>
      <div className="mt-5">
        <p className="mb-2 text-[13px] font-semibold text-ink-2">Sujet</p>
        <ChipGroup value={subject} onChange={setSubject} options={SUBJECTS.map((s) => ({ value: s, label: s }))} className="mx-0 flex-wrap overflow-visible px-0" />
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Nom complet" required error={errors.name}>
          <Input value={form.name} onChange={(e) => set("name")(e.target.value)} autoComplete="name" placeholder="Fatou Diop" />
        </Field>
        <Field label="Restaurant">
          <Input value={form.restaurant} onChange={(e) => set("restaurant")(e.target.value)} autoComplete="organization" placeholder="Chez Fatou" />
        </Field>
        <Field label="Téléphone" required error={errors.phone} className="sm:col-span-2">
          <Input value={form.phone} onChange={(e) => set("phone")(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="77 123 45 67" />
        </Field>
        <Field label="Message" required error={errors.message} className="sm:col-span-2">
          <Textarea value={form.message} onChange={(e) => set("message")(e.target.value)} rows={5} className="min-h-32" placeholder="Parlez-nous de votre restaurant et de vos besoins…" />
        </Field>
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-muted"><Mail size={14} /> Votre messagerie s&apos;ouvrira avec ce message prêt à envoyer.</p>
        <Button type="submit" size="lg"><Send size={16} /> Préparer l&apos;e-mail</Button>
      </div>
      {opened && (
        <p role="status" className="mt-4 rounded-xl bg-info-50 px-4 py-3 text-sm text-ink-2">
          Si votre messagerie ne s&apos;est pas ouverte, écrivez-nous directement à <a href={`mailto:${COMPANY.email}`} className="font-bold text-navy underline">{COMPANY.email}</a>.
        </p>
      )}
    </form>
  );
}
