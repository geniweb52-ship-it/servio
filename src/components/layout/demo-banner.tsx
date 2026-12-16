"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { IS_DEMO } from "@/lib/config";
import { useSession } from "@/lib/auth/session";
import { DEMO_ROLES, exitDemo, switchDemoRole, type DemoRole } from "@/lib/demo";
import { cn } from "@/lib/utils";

const LABEL: Record<DemoRole, string> = { gerant: "Gérant", manager: "Manager", caissier: "Caisse", cuisine: "Cuisine" };

/** Bandeau de la démo : rappelle que les données sont fictives, change de rôle, mène à l'inscription. */
export function DemoBanner() {
  const router = useRouter();
  const role = useSession((s) => s.user?.role);
  if (!IS_DEMO) return null;
  return (
    <div className="sticky top-0 z-50 bg-brand text-white shadow-[0_4px_14px_-6px_rgba(255,133,27,.8)]">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 text-[13px] sm:px-5">
        <span className="flex items-center gap-1.5 font-semibold"><Sparkles size={15} /> Démo SERVIO<span className="hidden font-normal text-white/80 sm:inline"> · restaurant et données fictifs</span></span>
        <div role="group" aria-label="Voir l'application en tant que" className="flex rounded-md bg-white/15 p-0.5">
          {DEMO_ROLES.map((r) => (
            <button key={r} type="button" onClick={() => router.push(switchDemoRole(r))} aria-pressed={role === r}
              className={cn("rounded px-2.5 py-1 font-semibold transition", role === r ? "bg-white text-brand-700" : "text-white/90 hover:bg-white/15")}>
              {LABEL[r]}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" onClick={() => exitDemo("/inscription")} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 font-semibold text-white hover:bg-navy-800">
            Créer mon compte <ArrowRight size={14} />
          </button>
          <button type="button" onClick={() => exitDemo("/")} className="rounded-md p-1.5 text-white/90 hover:bg-white/15" aria-label="Quitter la démo" title="Quitter la démo"><X size={16} /></button>
        </div>
      </div>
    </div>
  );
}

/** Pages de l'application qui font partie de la démo ; ailleurs (accueil, connexion, inscription…), on en sort. */
const DEMO_AREAS = ["/demo", "/dashboard", "/caisse", "/cuisine"];

/** Monté dans le layout racine : quitter l'application ramène l'onglet en mode normal (vrai site, vraie API). */
export function DemoScope() {
  const pathname = usePathname();
  useEffect(() => {
    if (IS_DEMO && !DEMO_AREAS.some((a) => pathname === a || pathname.startsWith(`${a}/`))) exitDemo(pathname + window.location.search);
  }, [pathname]);
  return null;
}
