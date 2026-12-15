/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

/** Symbole SERVIO (cloche + toque). */
export function LogoMark({ className, tile }: { className?: string; tile?: boolean }) {
  if (tile) {
    return (
      <span className={cn("inline-grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white p-1 shadow-soft", className)}>
        <img src="/brand/servio-mark.png" alt="" className="h-full w-full object-contain" />
      </span>
    );
  }
  return <img src="/brand/servio-mark.png" alt="SERVIO" className={cn("h-10 w-auto object-contain", className)} />;
}

/** Logo complet : symbole + mot « Servio ». `dark` = sur fond bleu nuit. */
export function Logo({ className, dark, size = "md" }: { className?: string; dark?: boolean; size?: "sm" | "md" | "lg" }) {
  const h = size === "sm" ? "h-7" : size === "md" ? "h-9" : "h-12";
  return (
    <span className={cn("inline-flex items-center gap-2", className)} aria-label="SERVIO">
      {dark ? (
        <>
          <span className={cn("inline-grid shrink-0 place-items-center rounded-xl bg-white p-1", size === "sm" ? "h-8 w-8" : size === "md" ? "h-10 w-10" : "h-12 w-12")}>
            <img src="/brand/servio-mark.png" alt="" className="h-full w-full object-contain" />
          </span>
          <span className={cn("font-display font-extrabold tracking-tight text-white", size === "sm" ? "text-lg" : size === "md" ? "text-[22px]" : "text-3xl")}>
            Servio<span className="text-brand">.</span>
          </span>
        </>
      ) : (
        <>
          <img src="/brand/servio-mark.png" alt="" className={cn(h, "w-auto object-contain")} />
          <img src="/brand/servio-wordmark.png" alt="Servio" className={cn(size === "sm" ? "h-5" : size === "md" ? "h-6" : "h-8", "w-auto object-contain")} />
        </>
      )}
    </span>
  );
}
