"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Échap pour fermer, verrouillage du défilement, focus initial et restauration. */
function useOverlay(open: boolean, onClose: () => void, panel: React.RefObject<HTMLElement | null>) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") close.current(); };
    window.addEventListener("keydown", h);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => {
      const el = panel.current?.querySelector<HTMLElement>("[autofocus], input:not([type=hidden]), select, textarea") ?? panel.current;
      el?.focus({ preventScroll: true });
    }, 30);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", h);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, panel]);
}

function Portal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}

/** Modale centrée sur ordinateur, feuille glissée depuis le bas sur mobile. */
export function Modal({ open, onClose, title, description, children, footer, size = "md", icon, hideClose }: {
  open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl"; icon?: ReactNode; hideClose?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, onClose, panel);
  if (!open) return null;
  return (
    <Portal>
      <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
        <div className="absolute inset-0 bg-navy-950/45 backdrop-blur-[3px] animate-fade" onClick={onClose} />
        <div
          ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
          className={cn(
            "relative flex max-h-[92dvh] w-full flex-col rounded-t-[28px] bg-surface shadow-pop outline-none animate-sheet sm:rounded-3xl sm:animate-pop",
            size === "sm" && "sm:max-w-md", size === "md" && "sm:max-w-lg", size === "lg" && "sm:max-w-2xl", size === "xl" && "sm:max-w-4xl",
          )}
        >
          <div className="flex justify-center pt-2.5 sm:hidden"><span className="h-1 w-10 rounded-full bg-line" /></div>
          <div className="flex items-start gap-3 px-5 pb-3 pt-4 sm:px-6 sm:pt-6">
            {icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">{icon}</span>}
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="font-display text-lg font-bold text-ink">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            {!hideClose && (
              <button onClick={onClose} className="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-line-2 hover:text-ink" aria-label="Fermer"><X size={18} /></button>
            )}
          </div>
          {children && <div className="thin-scrollbar overflow-y-auto px-5 pb-5 sm:px-6">{children}</div>}
          {footer && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
              {footer}
            </div>
          )}
        </div>
      </div>
    </Portal>
  );
}

/** Panneau latéral (droite) — feuille plein écran sur mobile. */
export function Drawer({ open, onClose, title, description, children, footer, width = "md" }: {
  open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; width?: "md" | "lg";
}) {
  const panel = useRef<HTMLElement>(null);
  const titleId = useId();
  useOverlay(open, onClose, panel);
  if (!open) return null;
  return (
    <Portal>
      <div className="fixed inset-0 z-[60]">
        <div className="absolute inset-0 bg-navy-950/45 backdrop-blur-[3px] animate-fade" onClick={onClose} />
        <aside
          ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
          className={cn("absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-pop outline-none animate-drawer", width === "md" ? "sm:max-w-md" : "sm:max-w-xl")}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-lg font-bold text-ink">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            <button onClick={onClose} className="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-line-2 hover:text-ink" aria-label="Fermer"><X size={18} /></button>
          </div>
          <div className="thin-scrollbar flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
          {footer && <div className="flex items-center gap-2 border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">{footer}</div>}
        </aside>
      </div>
    </Portal>
  );
}
