"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { roleHome } from "@/lib/auth/roles";
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, EyeOff, Info } from "lucide-react";
import { Button, Field, Input, Logo, Select } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { PLAN_CATALOG, TRIAL_DAYS } from "@/lib/catalog";
import { IS_MOCK } from "@/lib/config";
import { signup, type SignupInput } from "@/lib/services/auth";
import { cn, fcfa } from "@/lib/utils";

const TYPES = ["Restaurant", "Fast-food", "Maquis", "Dibiterie", "Café / salon de thé", "Traiteur", "Autre"];
const CITIES = ["Dakar", "Pikine", "Guédiawaye", "Rufisque", "Thiès", "Mbour", "Saint-Louis", "Touba", "Kaolack", "Ziguinchor", "Autre"];
const STEPS = ["Restaurant", "Compte"] as const;

type Form = SignupInput & { confirm: string };
type Errors = Partial<Record<keyof Form, string>>;

export default function SignupPage() {
  return <Suspense><Signup /></Suspense>;
}

function Signup() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>({ restaurantName: "", type: "Restaurant", city: "Dakar", ownerName: "", phone: "", email: "", password: "", confirm: "" });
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
      const user = await signup(input);
      // Mode API : le compte est créé et connecté, l'essai démarre tout de suite.
      if (user) { router.replace(roleHome[user.role]); return; }
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };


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
              <h1 className="mt-6 font-display text-[30px] font-bold tracking-tight text-navy">Demande enregistrée</h1>
              {IS_MOCK ? (
                <p className="mt-3 text-muted">Vous êtes sur la <b className="text-ink">version de démonstration</b> : aucun compte n&apos;a été créé. Explorez le restaurant d&apos;exemple pour découvrir SERVIO.</p>
              ) : (
                <p className="mt-3 text-muted">L&apos;équipe All-In-Tech active votre restaurant <b className="text-ink">{form.restaurantName}</b> et vous contacte au {form.phone}.</p>
              )}
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/connexion" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-600">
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

              <h1 className="font-display text-[28px] font-bold tracking-tight text-navy sm:text-[32px]">
                {step === 0 ? "Votre restaurant" : "Votre compte gérant"}
              </h1>
              <p className="mt-2 text-muted">
                {step === 0 ? `Quelques informations pour préparer votre espace. Vous profitez de ${TRIAL_DAYS} jours d'essai gratuit.` : "Vous serez l'administrateur de votre restaurant."}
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
              </div>

              {error && (
                <p role="alert" className="mt-5 flex items-center gap-2 rounded-xl bg-bad-50 px-4 py-3 text-sm font-medium text-bad"><AlertCircle size={16} /> {error}</p>
              )}

              <div className="mt-8 flex gap-3">
                {step > 0 && (
                  <Button type="button" variant="secondary" size="lg" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Retour</Button>
                )}
                <Button type="submit" size="lg" loading={busy} className="flex-1">
                  {step < STEPS.length - 1 ? <>Continuer <ArrowRight size={16} /></> : <>Démarrer mon essai gratuit <ArrowRight size={16} /></>}
                </Button>
              </div>
              {step === STEPS.length - 1 && (
                <p className="mt-4 text-center text-xs text-muted">{TRIAL_DAYS} jours d&apos;essai gratuit. Aucun moyen de paiement demandé.</p>
              )}
            </form>
          )}
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="relative">
          <p className="text-sm font-bold uppercase tracking-wider text-brand">Essai gratuit · {TRIAL_DAYS} jours</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight">{form.restaurantName || "Votre restaurant"}</h2>
          <p className="mt-1 text-white/60">{form.type} · {form.city}</p>
          <ol className="mt-8 space-y-5">
            {[
              ["Vous créez votre compte", `Votre essai gratuit de ${TRIAL_DAYS} jours démarre aussitôt. Aucun paiement demandé.`],
              ["Vous découvrez SERVIO", "Menu, stock, commandes QR, caisse : configurez votre restaurant librement."],
              ["Vous choisissez votre offre", `À la fin de l'essai, vous choisissez l'offre qui vous convient, à partir de ${fcfa(Math.min(...PLAN_CATALOG.filter((p) => p.active).map((p) => p.monthlyPrice)))} par mois.`],
              ["Vous réglez auprès d'All-In-Tech", "Par Wave, Orange Money ou en espèces. Votre compte est activé dès que le paiement est validé."],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 font-mono text-sm font-bold text-brand">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-white/65">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-white/50"><Check size={15} className="text-brand" strokeWidth={2.6} /> Sans engagement · Sans moyen de paiement à l&apos;inscription</p>
      </aside>
    </div>
  );
}
