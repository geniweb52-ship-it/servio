import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/ui";
import { COMPANY } from "./content";

const COLUMNS = [
  { title: "Produit", links: [["Fonctionnalités", "/fonctionnalites"], ["Tarifs", "/tarifs"], ["Mini-site démo", "/r/chez-fatou"], ["FAQ", "/faq"]] },
  { title: "Entreprise", links: [["À propos", "/a-propos"], ["Contact", "/contact"]] },
  { title: "Accès", links: [["Se connecter", "/connexion"], ["Créer mon compte", "/inscription"]] },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-navy-950 text-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_2fr]">
        <div>
          <Logo dark size="sm" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
            La plateforme de gestion des restaurants au Sénégal : commandes, caisse, cuisine et stock réunis dans un seul outil.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-white/70">
            <li className="flex items-center gap-2"><Mail size={15} className="text-brand" /> <a href={`mailto:${COMPANY.email}`} className="hover:text-white">{COMPANY.email}</a></li>
            <li className="flex items-center gap-2"><MapPin size={15} className="text-brand" /> {COMPANY.city}</li>
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <p className="text-xs font-bold uppercase tracking-wider text-white/40">{c.title}</p>
              <ul className="mt-4 space-y-2.5">
                {c.links.map(([label, href]) => (
                  <li key={href}><Link href={href} className="text-sm text-white/75 transition hover:text-white">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-5 py-5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} {COMPANY.product} · une solution {COMPANY.name}</p>
          <p>Fait au Sénégal, pour les restaurants du Sénégal.</p>
        </div>
      </div>
    </footer>
  );
}
