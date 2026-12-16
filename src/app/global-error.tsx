"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/error-reporting";

/** Dernier filet de sécurité (erreur dans la mise en page racine) : HTML minimal, sans dépendances. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { reportError(error, "global"); }, [error]);
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#F5F7FB", color: "#10264F", textAlign: "center" }}>
        <div style={{ padding: 24, maxWidth: 360 }}>
          <h1 style={{ fontSize: 20 }}>SERVIO a rencontré un problème</h1>
          <p style={{ color: "#5b6478", fontSize: 14 }}>L&apos;équipe a été prévenue automatiquement.</p>
          <button onClick={reset} style={{ marginTop: 12, background: "#FF851B", color: "#fff", border: 0, borderRadius: 10, padding: "10px 18px", fontWeight: 600, cursor: "pointer" }}>Réessayer</button>
        </div>
      </body>
    </html>
  );
}
