"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, EyeOff, Info } from "lucide-react";
import { Button, Field, Input, Logo, Select } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { PLAN_CATALOG } from "@/lib/catalog";
import { IS_MOCK } from "@/lib/config";
import { signup, type SignupInput } from "@/lib/services/auth";
import { cn, fcfa } from "@/lib/utils";

const TYPES = ["Restaurant", "Fast-food", "Maquis", "Dibiterie", "Café / salon de thé", "Traiteur", "Autre"];
const CITIES = ["Dakar", "Pikine", "Guédiawaye", "Rufisque", "Thiès", "Mbour", "Saint-Louis", "Touba", "Kaolack", "Ziguinchor", "Autre"];
const STEPS = ["Restaurant", "Compte", "Offre"] as const;

type Form = SignupInput & { confirm: string };
type Errors = Partial<Record<keyof Form, string>>;

export default function SignupPage() {
  return <Suspense><Signup /></Suspense>;
}

function Signup() {
  const params = useSearchParams();
  const initialPlan = PLAN_CATALOG.some((p) => p.id === params.get("offre")) ? params.get("offre")! : "pro";
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>({ restaurantName: "", type: "Restaurant", city: "Dakar", ownerName: "", phone: "", email: "", password: "", confirm: "", planId: initialPlan });
  const [errors, setErrors] = useState<Errors>({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (s: number): Errors => {
    const e: Errors = {};
    if (s === 0) {
      if (form.restaurantName.trim().length < 2) e.restaurantName = "Indiquez le nom du restaurant.";
    }
    if (s === 1) {
      if (!form.ownerName.trim()) e.ownerName = "Indiquez votre nom.";
      if (form.phone.replace(/\D/g, "").length < 9) e.phone = "Numéro incomplet (9 chiffres).";
      if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Adresse e-mail invalide.";
      if (form.password.length < 8) e.password = "8 caractères minimum.";
      if (form.confirm !== form.password) e.confirm = "Les mots de passe ne correspondent pas.";
    }
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    setBusy(true);
    setError(null);
    try {
      const { confirm: _c, ...input } = form;
      void _c;
      await signup(input);
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const plan = PLAN_CATALOG.find((p) => p.id === form.planId)!;

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1fr_minmax(420px,40%)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Retour à l'accueil"><Logo size="sm" /></Link>
          <p className="text-sm text-muted">Déjà inscrit ? <Link href="/connexion" className="font-bold text-brand-700 hover:text-brand">Se connecter</Link></p>
        </div>

        <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center py-10">
          {done ? (
            <div className="animate-in text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ok-50 text-ok"><CheckCircle2 size={34} /></span>
              <h1 className="mt-6 font-display text-[30px] font-extrabold tracking-tight text-navy">Demande enregistrée</h1>
              {IS_MOCK ? (
                <p className="mt-3 text-muted">Vous êtes sur la <b className="text-ink">version de démonstration</b> : aucun compte n&apos;a été créé. Explorez le restaurant d&apos;exemple pour découvrir SERVIO.</p>
              ) : (
                <p className="mt-3 text-muted">L&apos;équipe All-In-Tech active votre restaurant <b className="text-ink">{form.restaurantName}</b> et vous contacte au {form.phone}.</p>
              )}
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/connexion" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white shadow-brand hover:bg-brand-600">
                  {IS_MOCK ? "Essayer la démo" : "Se connecter"} <ArrowRight size={16} />
                </Link>
                <Link href="/" className="inline-flex h-12 items-center justify-center rounded-xl border border-line bg-white px-6 text-sm font-bold text-navy">Retour à l&apos;accueil</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="animate-in" key={step}>
              <ol className="mb-8 flex items-center gap-2" aria-label="Étapes">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex flex-1 items-center gap-2">
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold", i < step ? "bg-ok text-white" : i === step ? "bg-navy text-white" : "bg-line-2 text-muted")}>
                      {i < step ? <Check size={15} strokeWidth={3} /> : i + 1}
                    </span>
                    <span className={cn("hidden text-sm font-semibold sm:inline", i === step ? "text-navy" : "text-muted")}>{s}</span>
                    {i < STEPS.length - 1 && <span className={cn("h-0.5 flex-1 rounded-full", i < step ? "bg-ok" : "bg-line")} />}
                  </li>
                ))}
              </ol>

              <h1 className="font-display text-[28px] font-extrabold tracking-tight text-navy sm:text-[32px]">
                {step === 0 ? "Votre restaurant" : step === 1 ? "Votre compte gérant" : "Choisissez votre offre"}
              </h1>
              <p className="mt-2 text-muted">
                {step === 0 ? "Quelques informations pour préparer votre espace." : step === 1 ? "Vous serez l'administrateur de votre restaurant." : "Vous pourrez en changer à tout moment."}
              </p>

              {IS_MOCK && (
                <p className="mt-5 flex items-start gap-2 rounded-xl bg-info-50 px-4 py-3 text-[13px] text-ink-2">
                  <Info size={16} className="mt-0.5 shrink-0 text-info" /> Version de démonstration : les informations saisies ne sont envoyées nulle part.
                </p>
              )}

              <div className="mt-6 grid gap-4">
                {step === 0 && (
                  <>
                    <Field label="Nom du restaurant" required error={errors.restaurantName}>
                      <Input autoFocus value={form.restaurantName} onChange={(e) => set("restaurantName", e.target.value)} placeholder="Chez Fatou" autoComplete="organization" />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Type d'établissement">
                        <Select value={form.type} onChange={(e) => set("type", e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
                      </Field>
                      <Field label="Ville">
                        <Select value={form.city} onChange={(e) => set("city", e.target.value)}>{CITIES.map((c) => <option key={c}>{c}</option>)}</Select>
                      </Field>
                    </div>
                  </>
                )}
                {step === 1 && (
                  <>
                    <Field label="Nom complet" required error={errors.ownerName}>
                      <Input autoFocus value={form.ownerName} onChange={(e) => set("ownerName", e.target.value)} placeholder="Fatou Diop" autoComplete="name" />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Téléphone" required error={errors.phone}>
                        <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" placeholder="77 123 45 67" />
                      </Field>
                      <Field label="E-mail" required error={errors.email}>
                        <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" placeholder="vous@exemple.sn" />
                      </Field>
                    </div>
                    <Field label="Mot de passe" required error={errors.password} hint="8 caractères minimum.">
                      <div className="relative">
                        <Input type={show ? "text" : "password"} value={form.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" className="pr-11" />
                        <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink" aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                          {show ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                    </Field>
                    <Field label="Confirmer le mot de passe" required error={errors.confirm}>
                      <Input type={show ? "text" : "password"} value={form.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" />
                    </Field>
                  </>
                )}
                {step === 2 && (
                  <div role="radiogroup" aria-label="Offre" className="grid gap-3">
                    {PLAN_CATALOG.filter((p) => p.active).map((p) => {
                      const on = form.planId === p.id;
                      return (
                        <button
                          key={p.id} type="button" role="radio" aria-checked={on} onClick={() => set("planId", p.id)}
                          className={cn("flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition", on ? "border-brand bg-brand-50/60" : "border-line bg-surface hover:border-navy/20")}
                        >
                          <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2", on ? "border-brand bg-brand" : "border-line")}>{on && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 font-bold text-navy">{p.name} {p.highlighted && <span className="rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">Le plus choisi</span>}</span>
                            <span className="block text-[13px] text-muted">{p.description}</span>
                          </span>
                          <span className="text-right">
                            <span className="block font-display font-extrabold text-ink tabular">{fcfa(p.monthlyPrice)}</span>
                            <span className="text-xs text-muted">/ mois</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {error && (
                <p role="alert" className="mt-5 flex items-center gap-2 rounded-xl bg-bad-50 px-4 py-3 text-sm font-medium text-bad"><AlertCircle size={16} /> {error}</p>
              )}

              <div className="mt-8 flex gap-3">
                {step > 0 && (
                  <Button type="button" variant="secondary" size="lg" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Retour</Button>
                )}
                <Button type="submit" size="lg" loading={busy} className="flex-1">
                  {step < STEPS.length - 1 ? <>Continuer <ArrowRight size={16} /></> : <>Créer mon compte <ArrowRight size={16} /></>}
                </Button>
              </div>
              {step === STEPS.length - 1 && (
                <p className="mt-4 text-center text-xs text-muted">Aucun paiement en ligne. L&apos;abonnement se règle auprès d&apos;All-In-Tech.</p>
              )}
            </form>
          )}
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/25 blur-3xl" />
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-[0.07]" />
        <div className="relative">
          <p className="text-sm font-bold uppercase tracking-wider text-brand">Récapitulatif</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight">{form.restaurantName || "Votre restaurant"}</h2>
          <p className="mt-1 text-white/60">{form.type} · {form.city}</p>
          <div className="mt-8 rounded-2xl bg-white/[0.07] p-5 ring-1 ring-white/10">
            <div className="flex items-baseline justify-between">
              <p className="font-display text-lg font-extrabold">Offre {plan.name}</p>
              <p className="font-display font-extrabold tabular">{fcfa(plan.monthlyPrice)}<span className="text-sm font-medium text-white/55"> / mois</span></p>
            </div>
            <ul className="mt-4 space-y-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-white/80"><Check size={15} className="mt-0.5 shrink-0 text-brand" strokeWidth={2.6} /> {f}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="relative text-sm text-white/50">Sans engagement · Sans frais d&apos;installation · Accompagnement au démarrage</p>
      </aside>
    </div>
  );
}
