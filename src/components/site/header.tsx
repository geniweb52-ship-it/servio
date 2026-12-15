"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "./content";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-50 bg-navy text-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5 sm:px-8">
        <Link href="/" className="shrink-0" aria-label="SERVIO, accueil">
          <Logo dark size="sm" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href} href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={cn(
                "relative px-3 py-2 text-[14px] font-medium transition-colors",
                isActive(l.href) ? "text-white after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-brand" : "text-white/65 hover:text-white",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-1 sm:flex">
          <Link href="/connexion" className="px-3 py-2 text-[14px] font-medium text-white/80 hover:text-white">Se connecter</Link>
          <Link href="/inscription" className="ml-2 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-brand-600">
            Créer mon compte
          </Link>
        </div>

        <button
          type="button" onClick={() => setOpen((v) => !v)}
          className="-mr-2 ml-auto grid h-10 w-10 place-items-center rounded-lg text-white hover:bg-white/10 sm:ml-2 lg:hidden"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open}
        >
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-navy lg:hidden">
          <nav className="mx-auto max-w-[1200px] px-3 py-2 sm:px-6" aria-label="Navigation mobile">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href} href={l.href}
                className={cn("block rounded-lg px-3 py-3 text-[15px] font-medium", isActive(l.href) ? "bg-white/10 text-white" : "text-white/75")}
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 grid gap-2 border-t border-white/10 px-1 pb-2 pt-4 sm:hidden">
              <Link href="/inscription" className="flex h-11 items-center justify-center rounded-lg bg-brand text-[15px] font-semibold text-white">Créer mon compte</Link>
              <Link href="/connexion" className="flex h-11 items-center justify-center rounded-lg border border-white/20 text-[15px] font-medium text-white">Se connecter</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
