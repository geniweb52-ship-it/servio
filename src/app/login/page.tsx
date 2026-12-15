"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Boxes, QrCode, Smartphone } from "lucide-react";
import { Button, Field, Input, Logo } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12 animate-in">
          <h1 className="text-[28px] font-semibold tracking-tight">Bon retour 👋</h1>
          <p className="mt-1.5 text-sm text-muted">Connectez-vous à l'espace de gestion de votre restaurant.</p>
          <form
            className="mt-8 space-y-4"
            onSubmit={(e) => { e.preventDefault(); setLoading(true); setTimeout(() => router.push("/dashboard"), 500); }}
          >
            <Field label="Email ou téléphone"><Input defaultValue="gerant@chezfatou.sn" autoComplete="username" /></Field>
            <Field label="Mot de passe"><Input type="password" placeholder="••••••••" autoComplete="current-password" /></Field>
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-ink-2"><input type="checkbox" defaultChecked className="accent-brand" /> Rester connecté</label>
              <a className="font-medium text-brand hover:underline" href="#">Mot de passe oublié ?</a>
            </div>
            <Button size="lg" className="w-full" disabled={loading}>{loading ? "Connexion…" : <>Se connecter <ArrowRight size={16} /></>}</Button>
          </form>
          <p className="mt-6 text-center text-xs text-muted">Démo : n'importe quel mot de passe fonctionne.</p>
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} Servio · All-In-Tech</p>
      </div>

      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand/40 blur-3xl" />
        <div className="absolute -bottom-40 left-10 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative">
          <p className="text-sm font-medium text-white/50">La gestion de restaurant, simplement.</p>
          <h2 className="mt-3 max-w-md text-4xl font-semibold leading-[1.1] tracking-tight">Votre stock, vos commandes et vos tables, au même endroit.</h2>
        </div>
        <div className="relative grid gap-3">
          {[
            { icon: Boxes, t: "Stock en portions", d: "Chaque vente déduit automatiquement les portions utilisées." },
            { icon: QrCode, t: "QR code sur chaque table", d: "Le client scanne, commande, la cuisine reçoit." },
            { icon: Smartphone, t: "Mini-site de commande", d: "À emporter et livraison, partagé sur WhatsApp." },
          ].map((f) => (
            <div key={f.t} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand"><f.icon size={18} /></span>
              <div><p className="font-semibold">{f.t}</p><p className="text-sm text-white/60">{f.d}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
