"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lock, LogOut } from "lucide-react";
import { Button, Logo } from "@/components/ui";
import { PlanRequest } from "@/components/subscription/plan-request";
import { useSession } from "@/lib/auth/session";
import { loadMe, logout } from "@/lib/services/auth";
import { useServio } from "@/lib/store/restaurant";
import type { Subscription } from "@/lib/types";

const COPY: Record<NonNullable<Subscription["blockedReason"]>, { title: string; text: string }> = {
  essai_termine: {
    title: "Votre essai gratuit est terminé",
    text: "Merci d'avoir essayé SERVIO ! Choisissez votre offre, réglez auprès d'All-In-Tech, et votre compte sera activé dès réception du paiement. Vos données sont conservées.",
  },
  renouvellement: {
    title: "Votre abonnement est arrivé à échéance",
    text: "Réglez le renouvellement auprès d'All-In-Tech : votre compte sera réactivé dès réception du paiement. Vos données sont conservées.",
  },
  suspendu: {
    title: "L'accès à votre restaurant est suspendu",
    text: "Contactez l'équipe All-In-Tech pour régulariser la situation. Vos données sont conservées.",
  },
  resilie: {
    title: "Votre abonnement est résilié",
    text: "Contactez l'équipe All-In-Tech pour réactiver votre restaurant.",
  },
};

/** Écran affiché à la place de l'espace quand l'abonnement n'est plus actif. Rien n'est supprimé. */
export function SubscriptionBlocked() {
  const router = useRouter();
  const role = useSession((s) => s.user?.role);
  const restaurant = useServio((s) => s.restaurant);
  const reason = useServio((s) => s.subscription.blockedReason) ?? "essai_termine";
  const copy = COPY[reason];
  const canPay = role === "gerant" && (reason === "essai_termine" || reason === "renouvellement");

  // Dès qu'All-In-Tech active le compte, l'espace se débloque sans action (vérification chaque minute).
  useEffect(() => {
    const t = setInterval(() => { loadMe().catch(() => {}); }, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-5">
          <Logo />
          <Button variant="ghost" size="sm" onClick={() => { logout(); router.replace("/connexion"); }}>
            <LogOut size={16} /> Se déconnecter
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] px-5 py-10 sm:py-14">
        <div className="max-w-2xl">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy text-white"><Lock size={22} /></span>
          <p className="mt-5 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] text-brand-700">{restaurant.name}</p>
          <h1 className="mt-2 font-display text-[28px] font-bold tracking-tight text-navy sm:text-[34px]">{copy.title}</h1>
          <p className="mt-3 text-ink-2">
            {canPay || role === "gerant" ? copy.text : "L'accès à SERVIO est en pause pour votre restaurant. Prévenez votre gérant : il peut le réactiver en réglant l'abonnement."}
          </p>
        </div>
        {canPay && <div className="mt-10"><PlanRequest /></div>}
      </main>
    </div>
  );
}
