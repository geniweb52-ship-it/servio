"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button, LogoMark } from "@/components/ui";
import { reportError } from "@/lib/error-reporting";

/** Une page a planté : message clair, l'erreur est signalée à All-In-Tech, et on peut réessayer. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { reportError(error, "page"); }, [error]);
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas p-6 text-center">
      <div className="max-w-sm">
        <LogoMark className="mx-auto h-12" />
        <h1 className="mt-5 font-display text-xl font-extrabold text-ink">Oups, cette page a rencontré un problème</h1>
        <p className="mt-2 text-sm text-muted">L&apos;équipe SERVIO a été prévenue automatiquement. Vos données ne sont pas perdues.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={reset}><RotateCcw size={16} /> Réessayer</Button>
          <Button variant="secondary" onClick={() => window.location.assign("/")}>Accueil</Button>
        </div>
      </div>
    </div>
  );
}
