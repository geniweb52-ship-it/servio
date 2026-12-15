"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { can, roleHome, type Permission } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { useServio } from "@/lib/store/restaurant";
import { useHydrated } from "@/lib/hooks";
import { LogoMark } from "@/components/ui";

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

  useEffect(() => {
    if (!hydrated) return;
    if (!user) router.replace(`/connexion?next=${encodeURIComponent(pathname)}`);
    else if (!allowed) router.replace(roleHome[user.role]);
  }, [hydrated, user, allowed, router, pathname]);

  if (!hydrated || !allowed) return <SplashScreen />;
  return <>{children}</>;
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
