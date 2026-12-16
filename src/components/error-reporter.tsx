"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/error-reporting";

/** Écoute les erreurs JavaScript non gérées et les promesses rejetées, pour les signaler à All-In-Tech. */
export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      // Les erreurs de scripts tiers (extensions, autres domaines) n'ont pas de détail utile.
      if (!e.error && e.message === "Script error.") return;
      reportError(e.error ?? e.message, "window");
    };
    const onRejection = (e: PromiseRejectionEvent) => reportError(e.reason, "promise");
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
