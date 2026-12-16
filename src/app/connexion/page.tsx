"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Boxes, ChefHat, Eye, EyeOff, LayoutDashboard, Monitor, QrCode, Shield, Smartphone, UserCog } from "lucide-react";
import { Button, Field, Input, Logo } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { roleHome, roleLabel } from "@/lib/auth/roles";
import { IS_MOCK } from "@/lib/config";
import { demoAccounts, login } from "@/lib/services/auth";
import type { SessionUser } from "@/lib/auth/session";
import { MfaStep } from "@/components/auth/mfa-step";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const roleIcon: Record<Role, typeof Shield> = { super_admin: Shield, gerant: LayoutDashboard, manager: UserCog, caissier: Monitor, cuisine: ChefHat };

export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Super-admin : étape de double authentification après le mot de passe.
  const [mfa, setMfa] = useState<{ step: "setup" | "verify"; challenge: string } | null>(null);

  const go = (user: SessionUser) => router.push(next && next.startsWith("/") ? next : roleHome[user.role]);

  const submit = async (e?: string, p?: string) => {
    setError(null);
    setBusy(e ?? "form");
    try {
      const res = await login(e ?? email, p ?? password);
      if (res.kind === "mfa") { setMfa({ step: res.step, challenge: res.challenge }); setPassword(""); setBusy(null); return; }
      go(res.user);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  };

  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-12 sm:py-8">
        <Link href="/" className="w-fit"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10 animate-in">
          {mfa ? (
            <MfaStep step={mfa.step} challenge={mfa.challenge} email={email} onDone={go} onCancel={() => setMfa(null)} />
          ) : (<>
          <h1 className="font-display text-3xl font-extrabold">Bon retour</h1>
          <p className="mt-2 text-[15px] text-muted">Connectez-vous à votre espace SERVIO.</p>

          {error && (
            <p role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl border border-bad/20 bg-bad-50 px-4 py-3 text-sm text-bad animate-in">
              <AlertCircle size={17} className="mt-0.5 shrink-0" /> {error}
            </p>
          )}

          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <Field label="Email">
              <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@restaurant.sn" required />
            </Field>
            <Field label="Mot de passe">
              <div className="relative">
                <Input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pr-11" required />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-line-2" aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-ink-2"><input type="checkbox" defaultChecked className="h-4 w-4 accent-brand" /> Rester connecté</label>
              <a className="font-semibold text-brand-700 hover:underline" href="mailto:support@allintech.sn">Mot de passe oublié ?</a>
            </div>
            <Button type="submit" size="lg" className="w-full" loading={busy === "form"}>Se connecter <ArrowRight size={17} /></Button>
          </form>

          {IS_MOCK && (
            <div className="mt-8">
              <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-subtle"><span className="h-px flex-1 bg-line" />Démo : choisissez un profil<span className="h-px flex-1 bg-line" /></div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {demoAccounts.map((a) => {
                  const Icon = roleIcon[a.role];
                  return (
                    <button key={a.role} onClick={() => submit(a.email, "demo")} disabled={!!busy}
                      className={cn("flex items-center gap-2.5 rounded-xl border border-line p-2.5 text-left transition hover:border-brand/40 hover:bg-brand-50/40 disabled:opacity-60", a.role === "super_admin" && "col-span-2", busy === a.email && "border-brand bg-brand-50")}>
                      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg", a.role === "super_admin" ? "bg-navy text-white" : "bg-navy-50 text-navy")}><Icon size={17} /></span>
                      <span className="min-w-0"><span className="block text-sm font-semibold">{roleLabel[a.role]}</span><span className="block truncate text-xs text-muted">{a.name}</span></span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-8 text-center text-sm text-muted">Pas encore client ? <Link href="/inscription" className="font-semibold text-brand-700 hover:underline">Créer mon restaurant</Link></p>
          </>)}
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} SERVIO · une solution All-In-Tech</p>
      </div>

      <div className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-[0.15] [background-image:linear-gradient(to_right,rgb(255_255_255/0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.08)_1px,transparent_1px)]" />
        <div className="absolute -right-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-brand/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-10 h-96 w-96 rounded-full bg-navy-600/40 blur-3xl" />
        <div className="relative">
          <p className="text-sm font-semibold text-brand">Votre restaurant, plus intelligent.</p>
          <h2 className="mt-3 max-w-md font-display text-[40px] font-extrabold leading-[1.08]">Stock, commandes, caisse et cuisine, enfin réunis.</h2>
        </div>
        <div className="relative grid gap-3">
          {[
            { icon: Boxes, t: "Stock en portions", d: "Chaque vente déduit automatiquement les ingrédients." },
            { icon: QrCode, t: "QR code sur chaque table", d: "Le client scanne, commande, la cuisine reçoit." },
            { icon: Smartphone, t: "Mini-site de commande", d: "À emporter et livraison, partagé sur WhatsApp." },
          ].map((f, i) => (
            <div key={f.t} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur animate-in" style={{ animationDelay: `${i * 80}ms` }}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand shadow-brand"><f.icon size={19} /></span>
              <div><p className="font-semibold">{f.t}</p><p className="text-sm text-white/60">{f.d}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
