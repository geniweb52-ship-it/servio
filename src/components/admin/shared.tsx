"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { create } from "zustand";
import { AlertTriangle, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Badge, Button, Card, type Tone } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { getOverview, type RestaurantState } from "@/lib/services/admin";
import type { PaymentMethod, PlanId, Role } from "@/lib/types";

/* ---------- Libellés ---------- */

export const stateMeta: Record<RestaurantState, { label: string; tone: Tone }> = {
  essai: { label: "Essai en cours", tone: "info" },
  essai_termine: { label: "Essai terminé", tone: "warn" },
  actif: { label: "Payé", tone: "ok" },
  echu: { label: "Échéance dépassée", tone: "warn" },
  suspendu: { label: "Suspendu", tone: "bad" },
  archive: { label: "Archivé", tone: "neutral" },
};

export function StateBadge({ state }: { state: RestaurantState }) {
  const m = stateMeta[state];
  return <Badge tone={m.tone} dot>{m.label}</Badge>;
}

export const roleName: Record<Role, string> = { super_admin: "Super-admin", gerant: "Gérant", manager: "Manager", caissier: "Caissier", cuisine: "Cuisine" };
export const methodName: Record<PaymentMethod, string> = { wave: "Wave", orange_money: "Orange Money", especes: "Espèces", carte: "Carte" };
export const planName: Record<PlanId, string> = { essentiel: "Essentiel", pro: "Pro", business: "Premium" };

/** « 16 déc. 2026 · 11:05 » */
export function dateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })} · ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
}
export function dateOnly(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
}
/** « dans 3 j », « il y a 2 j » */
export function relativeDays(iso: string) {
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (days === 0) {
    const h = Math.round((new Date(iso).getTime() - Date.now()) / 3_600_000);
    return h >= 0 ? `dans ${h} h` : `il y a ${-h} h`;
  }
  return days > 0 ? `dans ${days} j` : `il y a ${-days} j`;
}

/* ---------- Chargement de données ---------- */

/** Charge des données de l'API (et les recharge quand `deps` change). */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  const reload = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    try {
      const d = await run();
      if (id === seq.current) { setData(d); setError(null); }
    } catch (e) {
      if (id === seq.current) setError(errorMessage(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [run]);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, loading, reload };
}

export function LoadError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <Card className="flex flex-col items-center gap-3 p-8 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-bad-50 text-bad"><AlertTriangle size={20} /></span>
      <div><p className="font-semibold text-ink">Chargement impossible</p><p className="mt-1 text-sm text-muted">{error}</p></div>
      <Button variant="secondary" size="sm" onClick={onRetry}><RefreshCw size={15} /> Réessayer</Button>
    </Card>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
      <span>Page {page} sur {pages} · {total} éléments</span>
      <div className="flex gap-1.5">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Page précédente"><ChevronLeft size={16} /></Button>
        <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Page suivante"><ChevronRight size={16} /></Button>
      </div>
    </div>
  );
}

/** Code à 6 chiffres de l'application d'authentification (actions sensibles). */
export function OtpInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <input
      value={value} autoFocus={autoFocus} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456"
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      className="h-12 w-full rounded-xl border border-line bg-surface px-4 text-center font-mono text-lg tracking-[0.4em] text-ink outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
    />
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <span className="text-xs text-muted">{children}</span>;
}

/* ---------- Pastilles du menu (demandes à valider, erreurs ouvertes) ---------- */

interface Badges { requests: number; errors: number; locked: number; refresh: () => Promise<void> }
export const useAdminBadges = create<Badges>((set) => ({
  requests: 0, errors: 0, locked: 0,
  refresh: async () => {
    try {
      const o = await getOverview();
      set({ requests: o.todo.requests.length, errors: o.health.openErrors, locked: o.health.lockedAccounts });
    } catch { /* pastilles facultatives */ }
  },
}));
