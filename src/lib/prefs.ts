"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Préférences de l'appareil (non liées au compte). */
interface Prefs {
  soundEnabled: boolean;
  soundVolume: number; // 0 → 1
  kitchenCompact: boolean;
  set: (p: Partial<Omit<Prefs, "set">>) => void;
}

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({ soundEnabled: true, soundVolume: 0.6, kitchenCompact: false, set: (p) => set(p) }),
    { name: "servio-prefs", storage: createJSONStorage(() => localStorage) },
  ),
);

let ctx: AudioContext | null = null;

/** Carillon court et agréable pour les nouvelles commandes. */
export function playChime(kind: "new" | "ready" = "new") {
  const { soundEnabled, soundVolume } = usePrefs.getState();
  if (!soundEnabled || typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new Ctx();
    const notes = kind === "new" ? [784, 1046, 1318] : [1046, 784];
    notes.forEach((freq, i) => {
      const t = ctx!.currentTime + i * 0.14;
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3 * soundVolume + 0.0001, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
  } catch {
    /* audio indisponible : on ignore */
  }
}
