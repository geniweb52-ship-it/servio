"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, LogIn, Menu, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "./content";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className={cn("mx-auto max-w-[1200px] px-3 transition-[padding] duration-300 sm:px-6", scrolled ? "pt-2" : "pt-3 sm:pt-5")}>
        <div className={cn(
          "flex h-14 items-center gap-2 rounded-2xl border border-white/10 bg-navy/95 px-3 text-white backdrop-blur-xl transition-shadow duration-300 sm:h-16 sm:px-4",
          scrolled ? "shadow-[0_18px_40px_-18px_rgba(16,38,79,.7)]" : "shadow-[0_14px_40px_-24px_rgba(16,38,79,.6)]",
        )}>
          <Link href="/" className="flex shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/20" aria-label="SERVIO, accueil">
            <Logo dark size="sm" />
          </Link>

          <nav className="ml-auto hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href} href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold transition-colors",
                  isActive(l.href) ? "bg-brand text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto hidden items-center gap-2 sm:flex lg:ml-4">
            <Link href="/connexion" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 px-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
              <LogIn size={16} /> Se connecter
            </Link>
            <Link href="/inscription" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white shadow-brand transition hover:bg-brand-600">
              Créer mon compte <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button" onClick={() => setOpen((v) => !v)}
            className="ml-auto grid h-10 w-10 place-items-center rounded-xl text-white hover:bg-white/10 sm:ml-1 lg:hidden"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        {open && (
          <div className="animate-in mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-pop lg:hidden">
            <nav aria-label="Navigation mobile">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.href} href={l.href}
                  className={cn("flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-semibold", isActive(l.href) ? "bg-brand-50 text-brand-700" : "text-ink hover:bg-canvas")}
                >
                  {l.label}
                  {isActive(l.href) && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
                </Link>
              ))}
            </nav>
            <div className="mt-2 grid gap-2 border-t border-line p-2 pt-3 sm:hidden">
              <Link href="/connexion" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold text-ink">
                <LogIn size={16} /> Se connecter
              </Link>
              <Link href="/inscription" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white">
                Créer mon compte <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
