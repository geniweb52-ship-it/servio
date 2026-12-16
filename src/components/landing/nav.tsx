"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { LogoMark } from "@/components/ui";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "@/components/site/content";

/** Navigation du site public : légère, blanche, collante. Le CTA reste accessible sur mobile. */
export function LandingNav({ cta = "Commencer gratuitement" }: { cta?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
    <header className={cn("sticky top-0 z-50 bg-white/90 backdrop-blur-md transition-shadow duration-200", scrolled && "shadow-[0_1px_0_var(--color-line)]")}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-5 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="SERVIO, accueil">
          <LogoMark className="h-9" />
          <span className="leading-none">
            <span className="block font-display text-[19px] font-extrabold tracking-[-0.02em] text-navy">Servio<span className="text-brand">.</span></span>
            <span className="mt-0.5 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">Par All-In-Tech</span>
          </span>
        </Link>

        <nav className="mx-auto hidden items-center gap-1 xl:flex" aria-label="Navigation principale">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-md px-3 py-2 text-[14px] font-medium transition-colors", active(l.href) ? "text-navy" : "text-muted hover:text-navy")}
            >
              {l.label}
              <span className={cn("mx-auto mt-0.5 block h-[2px] rounded-full bg-brand transition-all duration-200", active(l.href) ? "w-4" : "w-0")} />
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 xl:ml-0">
          <Link href="/connexion" className="hidden whitespace-nowrap rounded-md px-3 py-2 text-[14px] font-medium text-navy hover:bg-canvas sm:block">Se connecter</Link>
          <Link href="/inscription" className="group hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-md bg-navy px-4 text-[14px] font-semibold text-white transition-colors hover:bg-navy-800 sm:inline-flex">
            {cta} <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          <button
            type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu-mobile"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            className="-mr-2 grid h-11 w-11 place-items-center rounded-md text-navy hover:bg-canvas xl:hidden"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>

      {/* Menu mobile : plein écran sous la barre, CTA toujours en bas.
          Volontairement HORS du <header> : son backdrop-blur crée un bloc conteneur
          pour les éléments `fixed`, ce qui réduisait ce panneau à une hauteur nulle. */}
      <div id="menu-mobile" hidden={!open} className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col bg-white xl:hidden">
        <nav className="flex-1 overflow-y-auto px-5 pt-2" aria-label="Navigation mobile">
          {NAV_LINKS.map((l, i) => (
            <Link
              key={l.href} href={l.href} style={{ animationDelay: `${i * 30}ms` }}
              className="animate-in flex items-center justify-between border-b border-line py-4 font-display text-[22px] font-bold text-navy"
            >
              {l.label}
              {active(l.href) && <span className="h-2 w-2 rounded-full bg-brand" />}
            </Link>
          ))}
        </nav>
        <div className="grid gap-2 border-t border-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <Link href="/inscription" className="flex h-13 items-center justify-center rounded-md bg-brand text-[16px] font-semibold text-white">{cta}</Link>
          <Link href="/connexion" className="flex h-12 items-center justify-center rounded-md text-[15px] font-medium text-navy">Se connecter</Link>
        </div>
      </div>
    </>
  );
}
