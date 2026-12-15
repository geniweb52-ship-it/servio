"use client";

import { useEffect, type ReactNode } from "react";
import { create } from "zustand";
import { AlertTriangle, Bell, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastKind = "success" | "error" | "info" | "warning" | "order";

interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  text?: ReactNode;
  action?: { label: string; onClick: () => void };
  duration: number;
}

interface ToastState {
  items: ToastItem[];
  push: (t: Omit<ToastItem, "id" | "duration"> & { duration?: number }) => number;
  dismiss: (id: number) => void;
}

let counter = 0;
const useToasts = create<ToastState>((set) => ({
  items: [],
  push: (t) => {
    const id = ++counter;
    set((s) => ({ items: [...s.items.slice(-3), { duration: t.kind === "error" ? 6000 : 4000, ...t, id }] }));
    return id;
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

type Opts = { text?: ReactNode; action?: ToastItem["action"]; duration?: number };

/** Notifications : toast.success("Plat enregistré"), toast.error(...), toast.order(...) */
export const toast = {
  success: (title: string, o: Opts = {}) => useToasts.getState().push({ kind: "success", title, ...o }),
  error: (title: string, o: Opts = {}) => useToasts.getState().push({ kind: "error", title, ...o }),
  info: (title: string, o: Opts = {}) => useToasts.getState().push({ kind: "info", title, ...o }),
  warning: (title: string, o: Opts = {}) => useToasts.getState().push({ kind: "warning", title, ...o }),
  order: (title: string, o: Opts = {}) => useToasts.getState().push({ kind: "order", title, duration: 7000, ...o }),
};

const meta: Record<ToastKind, { icon: typeof Info; cls: string }> = {
  success: { icon: CheckCircle2, cls: "bg-ok-50 text-ok" },
  error: { icon: XCircle, cls: "bg-bad-50 text-bad" },
  info: { icon: Info, cls: "bg-info-50 text-info" },
  warning: { icon: AlertTriangle, cls: "bg-warn-50 text-warn" },
  order: { icon: Bell, cls: "bg-brand text-white animate-pulse-ring" },
};

export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] flex flex-col items-center gap-2 p-3 sm:inset-x-auto sm:bottom-0 sm:right-0 sm:top-auto sm:items-end sm:p-5" aria-live="polite">
      {items.map((t) => <ToastView key={t.id} t={t} />)}
    </div>
  );
}

function ToastView({ t }: { t: ToastItem }) {
  const dismiss = useToasts((s) => s.dismiss);
  useEffect(() => {
    const i = setTimeout(() => dismiss(t.id), t.duration);
    return () => clearTimeout(i);
  }, [t.id, t.duration, dismiss]);
  const M = meta[t.kind];
  const dark = t.kind === "order";
  return (
    <div className={cn(
      "pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-2xl border p-3.5 pr-2.5 shadow-pop animate-pop",
      dark ? "border-navy-800 bg-navy text-white" : "border-line bg-surface text-ink",
    )} role="status">
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", M.cls)}><M.icon size={18} /></span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm font-semibold">{t.title}</p>
        {t.text && <div className={cn("mt-0.5 text-[13px]", dark ? "text-white/70" : "text-muted")}>{t.text}</div>}
        {t.action && (
          <button onClick={() => { t.action!.onClick(); dismiss(t.id); }} className={cn("mt-2 text-[13px] font-semibold", dark ? "text-brand" : "text-brand-700 hover:underline")}>
            {t.action.label}
          </button>
        )}
      </div>
      <button onClick={() => dismiss(t.id)} className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-lg", dark ? "text-white/50 hover:bg-white/10" : "text-muted hover:bg-line-2")} aria-label="Fermer">
        <X size={15} />
      </button>
    </div>
  );
}
