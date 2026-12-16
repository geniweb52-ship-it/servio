"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, KeyRound, LogOut } from "lucide-react";
import { Button, Logo, toast } from "@/components/ui";
import { roleHome } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { exitSupport, logout } from "@/lib/services/auth";
import { ChangePasswordForm } from "./change-password-form";

/** Mot de passe temporaire donné par All-In-Tech : à remplacer avant d'accéder à l'espace. */
export function ChangePasswordScreen() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas p-5">
      <div className="w-full max-w-[420px] rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8 animate-in">
        <Logo />
        <span className="mt-6 grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700"><KeyRound size={20} /></span>
        <h1 className="mt-4 font-display text-2xl font-extrabold">Choisissez votre mot de passe</h1>
        <p className="mt-1.5 text-sm text-muted">
          Bonjour {user?.name.split(" ")[0]}, vous vous êtes connecté avec un mot de passe temporaire. Remplacez-le par un mot de passe que vous seul connaissez.
        </p>
        <div className="mt-6">
          <ChangePasswordForm
            currentLabel="Mot de passe temporaire"
            submitLabel="Enregistrer et continuer"
            onDone={() => { toast.success("Mot de passe enregistré"); if (user) router.replace(roleHome[user.role]); }}
          />
        </div>
        <button type="button" onClick={() => { logout(); router.replace("/connexion"); }} className="mt-5 flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <LogOut size={14} /> Se déconnecter
        </button>
      </div>
    </div>
  );
}

/** Bandeau du mode support : All-In-Tech consulte l'espace d'un restaurant, sans pouvoir rien modifier. */
export function SupportBanner() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const [left, setLeft] = useState<number | null>(null);
  const expiresAt = user?.support?.expiresAt;

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setLeft(Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000)));
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [expiresAt]);

  if (!user?.support) return null;
  const leave = () => {
    const back = exitSupport();
    router.replace(back ? "/admin/restaurants" : "/connexion");
  };
  return (
    <div className="no-print sticky top-0 z-[70] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-warn px-4 py-2 text-center text-[13px] font-semibold text-white shadow-soft">
      <span className="inline-flex items-center gap-1.5"><Eye size={15} /> Mode support All-In-Tech · lecture seule</span>
      <span className="font-normal opacity-90">{user.restaurantName}{left !== null && ` · encore ${left} min`}</span>
      <Button size="xs" variant="secondary" onClick={leave} className="h-7">Quitter le mode support</Button>
    </div>
  );
}
