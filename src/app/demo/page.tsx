"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SplashScreen } from "@/components/layout/guard";
import { IS_DEMO } from "@/lib/config";
import { armDemo, DEMO_ROLES, startDemo, type DemoRole } from "@/lib/demo";

/**
 * Ouverte par le QR code de l'accueil : la démo de l'application de gestion, sans compte.
 * `?role=caissier|cuisine` ouvre directement l'écran correspondant (gérant par défaut).
 */
export default function DemoPage() {
  const router = useRouter();
  useEffect(() => {
    if (!IS_DEMO) {
      // L'application lit le mode au chargement : on active la démo pour cet onglet puis on recharge.
      armDemo();
      window.location.reload();
      return;
    }
    const asked = new URLSearchParams(window.location.search).get("role") as DemoRole | null;
    router.replace(startDemo(asked && DEMO_ROLES.includes(asked) ? asked : "gerant"));
  }, [router]);
  return <SplashScreen />;
}
