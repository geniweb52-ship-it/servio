"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}

/**
 * Tableau sur ordinateur, liste de cartes sur mobile (aucun défilement horizontal).
 * `mobile` décrit la carte affichée sous 768 px.
 */
export function DataTable<T>({ rows, columns, rowKey, mobile, onRowClick, empty, className, rowClassName }: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  mobile: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  className?: string;
  rowClassName?: (row: T) => string | undefined;
}) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  return (
    <div className={className}>
      <div className="hidden md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn(
                  "whitespace-nowrap bg-canvas/60 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted first:pl-5 last:pr-5",
                  c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left", c.className,
                )}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn("transition-colors", onRowClick && "cursor-pointer hover:bg-canvas", rowClassName?.(row))}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3.5 align-middle first:pl-5 last:pr-5",
                    c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left", c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)}>
            {onRowClick ? (
              <button type="button" onClick={() => onRowClick(row)} className="block w-full px-4 py-3.5 text-left active:bg-canvas">{mobile(row)}</button>
            ) : (
              <div className={cn("px-4 py-3.5", rowClassName?.(row))}>{mobile(row)}</div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Menu d'actions « … » (fermeture au clic extérieur et à Échap). */
export function ActionMenu({ items, label = "Actions", align = "right" }: {
  items: ({ label: string; icon?: ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean } | "sep")[];
  label?: string; align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, [open]);
  return (
    <div ref={ref} className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={label} aria-expanded={open}
        className="grid h-9 w-9 place-items-center rounded-xl text-muted transition hover:bg-line-2 hover:text-ink">
        <MoreHorizontal size={18} />
      </button>
      {open && (
        <div className={cn("absolute z-40 mt-1 min-w-48 rounded-xl border border-line bg-surface p-1.5 shadow-pop animate-pop", align === "right" ? "right-0" : "left-0")} role="menu">
          {items.map((it, i) => it === "sep" ? <div key={i} className="my-1 h-px bg-line" /> : (
            <button
              key={i} role="menuitem" disabled={it.disabled}
              onClick={() => { setOpen(false); it.onClick(); }}
              className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition disabled:opacity-40",
                it.danger ? "text-bad hover:bg-bad-50" : "text-ink-2 hover:bg-line-2 hover:text-ink")}
            >
              {it.icon}{it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
