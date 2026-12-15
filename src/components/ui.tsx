"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { X, Sandwich, Drumstick, Fish, Soup, Salad, Pizza, IceCreamCone, Coffee, GlassWater, CupSoda, Beef, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Button ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark";
type Size = "sm" | "md" | "lg";

export function Button({
  variant = "primary", size = "md", className, children, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 select-none",
        "active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-12 px-5 text-[15px]",
        variant === "primary" && "bg-brand text-white hover:bg-brand-600 shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_1px_2px_rgb(233_76_18/0.4)]",
        variant === "dark" && "bg-ink text-white hover:bg-ink-2",
        variant === "secondary" && "bg-surface text-ink border border-line hover:bg-line-2",
        variant === "ghost" && "text-ink-2 hover:bg-line-2",
        variant === "danger" && "bg-bad-50 text-bad hover:bg-bad hover:text-white",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* ---------- Inputs ---------- */
const field =
  "w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 transition focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(field, "h-10", className)} {...props} />;
}
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(field, "py-2.5 min-h-20 resize-none", className)} {...props} />;
}
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(field, "h-10 pr-8 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2377726a%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-no-repeat bg-[right_12px_center]", className)} {...props}>
      {children}
    </select>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/* ---------- Switch ---------- */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors", checked ? "bg-ok" : "bg-line")}
    >
      <span className={cn("inline-block h-5 w-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

/* ---------- Badge ---------- */
type Tone = "neutral" | "brand" | "ok" | "warn" | "bad" | "info";
export function Badge({ tone = "neutral", children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        tone === "neutral" && "bg-line-2 text-ink-2",
        tone === "brand" && "bg-brand-50 text-brand-600",
        tone === "ok" && "bg-ok-50 text-ok",
        tone === "warn" && "bg-warn-50 text-warn",
        tone === "bad" && "bg-bad-50 text-bad",
        tone === "info" && "bg-info-50 text-info",
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/* ---------- Card ---------- */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-line bg-surface shadow-soft", className)}>{children}</div>;
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, description, children, footer, size = "md" }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg";
}) {
  useEsc(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-in" onClick={onClose} />
      <div
        className={cn(
          "relative w-full bg-surface shadow-pop rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col animate-sheet sm:animate-in",
          size === "sm" && "sm:max-w-sm", size === "md" && "sm:max-w-lg", size === "lg" && "sm:max-w-2xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-line-2" aria-label="Fermer"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Drawer (panneau latéral) ---------- */
export function Drawer({ open, onClose, title, children, footer }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode;
}) {
  useEsc(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-in" onClick={onClose} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-md bg-surface shadow-pop flex flex-col animate-drawer">
        <div className="flex items-center justify-between border-b border-line px-5 h-16">
          <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-line-2" aria-label="Fermer"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
      </aside>
    </div>
  );
}

function useEsc(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = prev; };
  }, [open, onClose]);
}

/* ---------- Divers ---------- */
export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-line-2 text-muted">{icon}</div>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}

export function Logo({ className }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex h-10 items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/servio-logo.png"
        alt="Servio"
        className="h-12 w-auto max-w-[190px] object-contain"
      />
    </span>
  );
}

const tints = [
  ["#fff1e8", "#ff5b1f"], ["#fff7e0", "#c27c0e"], ["#eaf7ee", "#16a34a"],
  ["#eaf1ff", "#2563eb"], ["#f6ecfb", "#9333ea"], ["#f1efea", "#57534e"],
];
const iconRules: [RegExp, LucideIcon][] = [
  [/burger|cheese/i, Sandwich], [/chawarma|wrap|tacos/i, Sandwich], [/poulet|chicken|aile/i, Drumstick],
  [/poisson|thiof|fish/i, Fish], [/riz|thi[eé]b|attiéké|attieke|plat/i, Soup], [/frite/i, Salad],
  [/pizza/i, Pizza], [/glace|dessert/i, IceCreamCone], [/caf[eé]|th[eé]/i, Coffee],
  [/eau/i, GlassWater], [/coca|soda|jus|bissap|bouye|boisson/i, CupSoda], [/viande|steak|boeuf/i, Beef],
];
export function DishImage({ name, image, className, rounded = "rounded-xl" }: { name: string; image?: string; className?: string; rounded?: string }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={name} className={cn("object-cover", rounded, className)} />;
  }
  const i = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % tints.length;
  const [bg, fg] = tints[i];
  const Icon = iconRules.find(([r]) => r.test(name))?.[1] ?? UtensilsCrossed;
  return (
    <div
      className={cn("relative grid place-items-center overflow-hidden select-none", rounded, className)}
      style={{ background: `radial-gradient(120% 90% at 30% 20%, #ffffff 0%, ${bg} 60%)` }}
      aria-label={name}
    >
      <div className="absolute inset-0 opacity-[0.35]" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, ${fg}33 1px, transparent 0)`, backgroundSize: "14px 14px" }} />
      <Icon className="relative h-[34%] w-[34%] max-h-14 max-w-14 min-h-5 min-w-5" style={{ color: fg }} strokeWidth={1.6} />
    </div>
  );
}
