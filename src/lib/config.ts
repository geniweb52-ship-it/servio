/**
 * Configuration frontend.
 *
 * NEXT_PUBLIC_DATA_SOURCE :
 *   - "api" (défaut) : appels réels vers l'API NestJS (NEXT_PUBLIC_API_URL) et Socket.IO (NEXT_PUBLIC_WS_URL).
 *   - "mock"         : ancienne démo stockée dans le navigateur (src/lib/mock), à activer explicitement.
 *                      Un badge « Démo » est alors visible dans l'interface.
 */
export const DATA_SOURCE: "mock" | "api" = process.env.NEXT_PUBLIC_DATA_SOURCE === "mock" ? "mock" : "api";

/** Marqueur de la démo ouverte par /demo (QR code de l'accueil), propre à l'onglet. */
export const DEMO_FLAG = "servio-tryout";

/**
 * Démo de l'application de gestion lancée depuis /demo : données fictives, jamais d'appel à l'API.
 * Lu au chargement de la page (onglet seulement) : /demo recharge la page après l'avoir activé.
 */
export const IS_DEMO = (() => {
  if (typeof window === "undefined") return false;
  try { return window.sessionStorage.getItem(DEMO_FLAG) === "1"; } catch { return false; }
})();

export const IS_MOCK = DATA_SOURCE === "mock" || IS_DEMO;

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? API_URL;

/** Latence simulée des mutations en mode démo, pour que les états de chargement restent visibles. */
export const MOCK_LATENCY_MS = 250;
