"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useServio } from "@/lib/store/restaurant";
import { playChime } from "@/lib/prefs";
import { errorMessage } from "@/lib/api/client";
import type { Order } from "@/lib/types";

/** true une fois monté côté client (les stores persistés sont alors disponibles). */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}

/** Re-rend le composant à intervalle régulier (temps écoulé, retards…). */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(i);
  }, [intervalMs]);
  return now;
}

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return match;
}

export type AsyncState<T> =
  | { status: "loading"; data?: T; error?: undefined }
  | { status: "success"; data: T; error?: undefined }
  | { status: "error"; data?: T; error: string };

/** Charge une ressource asynchrone avec états loading / success / error et rechargement. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  const seq = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  const reload = useCallback(() => {
    const id = ++seq.current;
    setState((s) => ({ status: "loading", data: s.data }));
    run()
      .then((data) => id === seq.current && setState({ status: "success", data }))
      .catch((e) => id === seq.current && setState((s) => ({ status: "error", data: s.data, error: errorMessage(e) })));
  }, [run]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}

/** Exécute une action avec état « en cours » (pour les boutons). */
export function useAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const run = useCallback(async (...args: A) => {
    setPending(true);
    try { return await fn(...args); } finally { setPending(false); }
  }, [fn]);
  return [run, pending] as const;
}

/**
 * Détecte les nouvelles commandes (QR, mini-site, caisse) et déclenche
 * le carillon + le callback. Ignore les commandes déjà présentes au montage.
 */
export function useNewOrders(onNew?: (o: Order) => void, opts: { ignoreStaffOrders?: boolean } = {}) {
  const orders = useServio((s) => s.orders);
  const ignoreStaff = opts.ignoreStaffOrders ?? false;
  const seen = useRef<Set<string> | null>(null);
  const cb = useRef(onNew);
  cb.current = onNew;

  useEffect(() => {
    if (seen.current === null) { seen.current = new Set(orders.map((o) => o.id)); return; }
    const fresh = orders.filter((o) => !seen.current!.has(o.id));
    orders.forEach((o) => seen.current!.add(o.id));
    const incoming = fresh.filter((o) => o.status === "nouvelle" && !(ignoreStaff && o.cashierName));
    if (incoming.length) {
      playChime("new");
      incoming.forEach((o) => cb.current?.(o));
    }
  }, [orders, ignoreStaff]);
}
