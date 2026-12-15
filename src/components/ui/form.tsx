"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ChevronDown, Minus, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] sm:text-sm text-ink placeholder:text-subtle transition " +
  "hover:border-navy/20 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/12 disabled:bg-canvas disabled:text-muted " +
  "aria-[invalid=true]:border-bad aria-[invalid=true]:ring-bad/10";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(fieldClass, "h-11 sm:h-10", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(fieldClass, "min-h-20 resize-none py-2.5", className)} {...props} />;
});

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn("relative", className?.includes("w-auto") && "w-auto")}>
      <select className={cn(fieldClass, "h-11 cursor-pointer appearance-none pr-9 sm:h-10", className)} {...props}>{children}</select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
    </div>
  );
}

export function Field({ label, hint, error, children, className, required }: {
  label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string; required?: boolean;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">
        {label}{required && <span className="ml-0.5 text-brand-700">*</span>}
      </span>
      {children}
      {error ? <span className="mt-1.5 block text-xs font-medium text-bad">{error}</span> : hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder = "Rechercher…", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-10 pr-9" aria-label={placeholder} />
      {value && (
        <button type="button" onClick={() => onChange("")} className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-line-2" aria-label="Effacer">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

/** Saisie numérique avec boutons − / + (grandes zones tactiles). */
export function Stepper({ value, onChange, min = 0, max = Infinity, step = 1, size = "md", decimals = false, className }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; size?: "sm" | "md" | "lg"; decimals?: boolean; className?: string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 1000) / 1000));
  const btn = cn("grid place-items-center text-ink-2 transition hover:bg-line-2 hover:text-ink active:scale-90 disabled:opacity-30",
    size === "sm" && "h-8 w-8", size === "md" && "h-10 w-10", size === "lg" && "h-14 w-14");
  return (
    <div className={cn("inline-flex items-center overflow-hidden rounded-xl border border-line bg-surface", className)}>
      <button type="button" className={btn} onClick={() => onChange(clamp(value - step))} disabled={value <= min} aria-label="Diminuer"><Minus size={size === "lg" ? 20 : 15} /></button>
      <input
        type="number" inputMode={decimals ? "decimal" : "numeric"} step={decimals ? "any" : step} value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        className={cn("w-14 border-x border-line bg-transparent text-center font-semibold tabular focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
          size === "sm" && "h-8 w-10 text-sm", size === "md" && "h-10 text-[15px]", size === "lg" && "h-14 w-24 text-2xl")}
        aria-label="Quantité"
      />
      <button type="button" className={btn} onClick={() => onChange(clamp(value + step))} disabled={value >= max} aria-label="Augmenter"><Plus size={size === "lg" ? 20 : 15} /></button>
    </div>
  );
}

export function Checkbox({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4.5 w-4.5 cursor-pointer rounded accent-brand" />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
    </label>
  );
}
