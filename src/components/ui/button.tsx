"use client";

import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ComponentProps } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "navy" | "secondary" | "ghost" | "danger" | "success" | "soft";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

export function buttonClass({ variant = "primary", size = "md", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold",
    "transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-out",
    "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45",
    "focus-visible:outline-none focus-visible:ring-4",
    size === "xs" && "h-7 rounded-lg px-2.5 text-xs",
    size === "sm" && "h-9 px-3 text-[13px]",
    size === "md" && "h-10 px-4 text-sm",
    size === "lg" && "h-12 px-5 text-[15px]",
    size === "xl" && "h-14 rounded-2xl px-6 text-base",
    variant === "primary" && "bg-brand text-white shadow-brand hover:bg-brand-600 focus-visible:ring-brand/30",
    variant === "navy" && "bg-navy text-white hover:bg-navy-800 focus-visible:ring-navy/25",
    variant === "secondary" && "border border-line bg-surface text-ink shadow-soft hover:border-navy/20 hover:bg-canvas focus-visible:ring-navy/10",
    variant === "ghost" && "text-ink-2 hover:bg-line-2 hover:text-ink focus-visible:ring-navy/10",
    variant === "soft" && "bg-navy-50 text-navy hover:bg-navy-100 focus-visible:ring-navy/15",
    variant === "danger" && "bg-bad text-white hover:bg-bad/90 focus-visible:ring-bad/25",
    variant === "success" && "bg-ok text-white hover:bg-ok/90 focus-visible:ring-ok/25",
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean };

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant, size, loading, className, children, disabled, type = "button", ...props }, ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass({ variant, size, className })} {...props}>
      {loading && <Loader2 size={16} className="absolute animate-spin" />}
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
    </button>
  );
});

export function LinkButton({ variant, size, className, ...props }: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}

/** Bouton icône carré, avec libellé accessible obligatoire. */
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: "sm" | "md" | "lg"; tone?: "default" | "dark" }>(
  function IconButton({ label, size = "md", tone = "default", className, children, type = "button", ...props }, ref) {
    return (
      <button
        ref={ref} type={type} aria-label={label} title={label}
        className={cn(
          "inline-grid shrink-0 place-items-center rounded-xl transition active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-4",
          size === "sm" && "h-8 w-8", size === "md" && "h-10 w-10", size === "lg" && "h-12 w-12",
          tone === "default" && "text-ink-2 hover:bg-line-2 hover:text-ink focus-visible:ring-navy/10",
          tone === "dark" && "text-white/70 hover:bg-white/10 hover:text-white focus-visible:ring-white/20",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);
