/**
 * Configuration frontend.
 *
 * NEXT_PUBLIC_DATA_SOURCE :
 *   - "mock" (défaut) : données de démonstration stockées dans le navigateur (src/lib/mock).
 *                       Un badge « Démo » reste visible dans l'interface.
 *   - "api"           : appels réels vers l'API NestJS (NEXT_PUBLIC_API_URL) et Socket.IO (NEXT_PUBLIC_WS_URL).
 */
export const DATA_SOURCE: "mock" | "api" = process.env.NEXT_PUBLIC_DATA_SOURCE === "api" ? "api" : "mock";
export const IS_MOCK = DATA_SOURCE === "mock";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? API_URL;

/** Latence simulée des mutations en mode démo, pour que les états de chargement restent visibles. */
export const MOCK_LATENCY_MS = 250;
