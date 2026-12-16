import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { IS_MOCK } from "@/lib/config";

/**
 * Remonte une erreur d'écran au serveur (page « Erreurs » d'All-In-Tech).
 * Jamais bloquant, et limité : 5 envois par page et pas deux fois le même message.
 */
const sent = new Set<string>();

export function reportError(error: unknown, context?: string) {
  if (IS_MOCK || typeof window === "undefined" || sent.size >= 5) return;
  const err = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Erreur inconnue");
  const message = `${context ? `[${context}] ` : ""}${err.name}: ${err.message}`.slice(0, 1000);
  if (sent.has(message)) return;
  sent.add(message);
  // Seul le chemin de la page est transmis (pas de paramètres d'URL, qui peuvent contenir des données personnelles).
  void http.post(endpoints.clientErrors, { message, stack: err.stack?.slice(0, 8000), url: window.location.pathname }).catch(() => {});
}
