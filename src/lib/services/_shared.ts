import { MOCK_LATENCY_MS } from "@/lib/config";

/** Petite latence en mode démo pour que les états de chargement restent perceptibles. */
export function mockDelay(ms = MOCK_LATENCY_MS) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

export function nowIso() {
  return new Date().toISOString();
}
