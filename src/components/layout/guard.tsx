"use client";

import { useEffect, useState, type ReactNode } from "react";
import { IS_MOCK } from "@/lib/config";
import { errorMessage, SESSION_EXPIRED_EVENT, SUBSCRIPTION_INACTIVE_EVENT } from "@/lib/api/client";
import { ChangePasswordScreen, SupportBanner } from "@/components/auth/account-screens";
import { SubscriptionBlocked } from "@/components/subscription/subscription-blocked";
import { exitSupport, loadMe, logout } from "@/lib/services/auth";
import { syncOrders } from "@/lib/services/orders";
import { useDemoService } from "@/lib/demo";
import { DemoBanner } from "./demo-banner";
import { useRealtimeStatus } from "@/lib/realtime";
import { toast } from "@/components/ui";
import { usePathname, useRouter } from "next/navigation";
import { can, roleHome, type Permission } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { useServio } from "@/lib/store/restaurant";
import { useHydrated } from "@/lib/hooks";
import { LogoMark } from "@/components/ui";

/** Profil relu depuis l'API au moins une fois dans cet onglet. */
let profileRefreshed = false;

/**
 * Protège un espace : session obligatoire + permission requise.
 * Sans session → /connexion ; sans permission → page d'accueil du rôle.
 */
export function RoleGuard({ perm, children }: { perm: Permission; children: ReactNode }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const user = useSession((s) => s.user);
  const restaurant = useServio((s) => s.restaurant);
  const allowed = !!user && can(user.role, perm, restaurant);
  // Mode API : le restaurant n'est pas gardé entre deux visites, on le recharge depuis /auth/me.
  const needsProfile = !IS_MOCK && !!user?.restaurantId && restaurant.id !== user.restaurantId;
  const [loadError, setLoadError] = useState<string | null>(null);
  // Essai terminé, renouvellement dû ou compte suspendu (calculé par l'API, jamais côté navigateur).
  const subscriptionActive = useServio((s) => s.subscription.active);
  const blocked = !IS_MOCK && !!user?.restaurantId && subscriptionActive === false;

  // Le profil gardé dans l'onglet peut être périmé (essai expiré, compte activé) : on le relit une fois par onglet.
  useEffect(() => {
    if (IS_MOCK || !hydrated || needsProfile || !user?.restaurantId || profileRefreshed) return;
    profileRefreshed = true;
    loadMe().catch(() => { profileRefreshed = false; });
  }, [hydrated, needsProfile, user?.restaurantId]);

  // Démo de l'accueil : des commandes fictives arrivent pendant la visite (sans effet hors démo).
  useDemoService();

  // Secours : si le direct (Socket.IO) est coupé ou absent de l'écran, commandes et stock relus toutes les 15 s.
  const live = !IS_MOCK && hydrated && !needsProfile && allowed && !!user?.restaurantId && !blocked && !user?.mustChangePassword;
  useEffect(() => {
    if (!live) return;
    const tick = () => {
      if (document.visibilityState === "visible" && useRealtimeStatus.getState().status !== "live") syncOrders().catch(() => {});
    };
    const timer = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [live]);

  // L'API a répondu 402 pendant l'utilisation : on relit le profil pour afficher l'écran de fin d'essai.
  useEffect(() => {
    if (IS_MOCK) return;
    const onInactive = () => { loadMe().catch(() => {}); };
    window.addEventListener(SUBSCRIPTION_INACTIVE_EVENT, onInactive);
    return () => window.removeEventListener(SUBSCRIPTION_INACTIVE_EVENT, onInactive);
  }, []);

  // Jeton refusé (expiré, compte désactivé, déconnexion forcée) : retour à la connexion.
  // En mode support expiré, on retrouve la session super-admin mise de côté.
  useEffect(() => {
    if (IS_MOCK) return;
    const onExpired = () => {
      if (useSession.getState().user?.support && exitSupport()) {
        toast.info("Session support terminée");
        router.replace("/admin/restaurants");
        return;
      }
      logout();
      toast.error("Session terminée", { text: "Reconnectez-vous pour continuer." });
      router.replace(`/connexion?next=${encodeURIComponent(window.location.pathname)}`);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [router]);

  useEffect(() => {
    if (!hydrated || !needsProfile) return;
    let cancelled = false;
    setLoadError(null);
    loadMe().catch((e) => { if (!cancelled) setLoadError(errorMessage(e)); });
    return () => { cancelled = true; };
  }, [hydrated, needsProfile]);

  useEffect(() => {
    if (!hydrated || needsProfile) return;
    if (!user) router.replace(`/connexion?next=${encodeURIComponent(pathname)}`);
    else if (!allowed) router.replace(roleHome[user.role]);
  }, [hydrated, needsProfile, user, allowed, router, pathname]);

  if (loadError) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas p-6 text-center">
        <div>
          <p className="font-semibold text-navy">Impossible de charger votre espace</p>
          <p className="mt-1 text-sm text-muted">{loadError}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white">Réessayer</button>
        </div>
      </div>
    );
  }
  if (!hydrated || needsProfile || !allowed) return <SplashScreen />;
  if (user?.mustChangePassword) return <ChangePasswordScreen />;
  if (blocked && !user?.support) return <SubscriptionBlocked />;
  return <>{user?.support && <SupportBanner />}<DemoBanner />{children}</>;
}

export function SplashScreen() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-4 animate-fade">
        <LogoMark className="h-14 animate-pulse" />
        <div className="h-1 w-24 overflow-hidden rounded-full bg-line"><div className="skeleton h-full w-full" /></div>
      </div>
    </div>
  );
}
