 "use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bell, Boxes, Check, ChevronDown, Menu, Play, QrCode, ShieldCheck, Smartphone, TrendingUp, Users, UtensilsCrossed, X } from "lucide-react";
import { Logo } from "@/components/ui";

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh overflow-hidden bg-[#f7f8fc]">
      <header className="absolute left-0 right-0 top-0 z-50">
        <div className="mx-auto mt-3 max-w-[1180px] px-3 sm:mt-5 sm:px-6">
          <div className="flex h-14 items-center rounded-2xl border border-white/10 bg-[#102d56]/95 px-3 text-white shadow-[0_14px_40px_-20px_rgba(16,45,86,.75)] backdrop-blur-xl sm:h-16 sm:px-5">
            <Link href="/" className="flex items-center" aria-label="Accueil Servio"><Logo /></Link>
            <nav className="ml-auto hidden items-center gap-1 lg:flex">
              <Link href="/" className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-3 text-sm font-semibold text-white"><UtensilsCrossed size={15} /> Accueil</Link>
              <a href="#fonctionnalites" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">Fonctionnalités <ChevronDown size={13} /></a>
              <a href="#tarifs" className="h-9 rounded-lg px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">Tarifs</a>
              <a href="#a-propos" className="h-9 rounded-lg px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">À propos</a>
              <a href="#faq" className="h-9 rounded-lg px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">FAQ</a>
            </nav>
            <div className="ml-3 hidden items-center gap-2 sm:flex">
              <Link href="/login" className="hidden h-10 items-center gap-2 rounded-xl border border-white/20 px-3 text-sm font-semibold text-white transition hover:bg-white/10 xl:inline-flex"><Users size={16} /> Se connecter</Link>
              <Link href="/dashboard" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(255,91,31,.9)] hover:bg-brand-600">Créer mon compte <ArrowRight size={15} /></Link>
            </div>
            <button type="button" onClick={() => setMenuOpen((v) => !v)} className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-white hover:bg-white/10 sm:hidden" aria-label="Ouvrir le menu">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
          {menuOpen && (
            <nav className="mt-2 rounded-2xl border border-line bg-white p-2 shadow-pop sm:hidden">
              <Link href="/" className="block rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand">Accueil</Link>
              <a href="#fonctionnalites" onClick={() => setMenuOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium">Fonctionnalités</a>
              <a href="#tarifs" onClick={() => setMenuOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium">Tarifs</a>
              <Link href="/login" className="block rounded-xl px-4 py-3 text-sm font-medium">Se connecter</Link>
              <Link href="/dashboard" className="mt-1 block rounded-xl bg-brand px-4 py-3 text-center text-sm font-semibold text-white">Créer mon compte</Link>
            </nav>
          )}
        </div>
      </header>

      <main>
        <section className="relative min-h-[600px] overflow-hidden pt-24 sm:min-h-[560px] sm:pt-28 lg:min-h-[560px] lg:pt-28">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#f7f8fc_0%,#f7f8fc_46%,rgba(247,248,252,.78)_58%,rgba(247,248,252,.05)_100%),url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1800&q=88')] bg-cover bg-[center_56%]" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#f7f8fc] to-transparent" />
          <div className="relative mx-auto grid max-w-[1180px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-[44%_56%]">
            <div className="max-w-[560px] py-8 sm:py-10 lg:py-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand/10 bg-brand-50 px-3 py-1.5 text-xs font-bold text-[#173b72] shadow-soft">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-white"><QrCode size={12} /></span>
                La solution tout-en-un pour vos restaurants
              </div>
              <h1 className="mt-5 text-[42px] font-bold leading-[1.02] tracking-[-0.04em] text-[#173b72] sm:text-[54px] lg:text-[58px]">
                Gérez votre restaurant en toute simplicité avec <span className="text-brand">Servio !</span>
              </h1>
              <p className="mt-5 max-w-[520px] text-base font-medium leading-relaxed text-ink-2 sm:text-lg">
                Suivez votre stock, recevez les commandes QR code et en ligne, gérez votre équipe et boostez vos ventes.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/dashboard" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(255,91,31,.8)] transition hover:-translate-y-0.5 hover:bg-brand-600">
                  Commencer gratuitement <ArrowRight size={17} />
                </Link>
                <Link href="/r/chez-fatou/t/t_2" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-brand/20 bg-white/90 px-5 text-sm font-bold text-[#173b72] shadow-soft transition hover:-translate-y-0.5">
                  <Play size={16} fill="currentColor" /> Voir la démo
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-xs font-bold text-[#173b72] sm:text-sm">
                <span className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand"><UtensilsCrossed size={14} /></span> +500 restaurants</span>
                <span className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand"><Users size={14} /></span> +50 000 clients</span>
                <span className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand"><ShieldCheck size={14} /></span> 100% sécurisé</span>
              </div>
            </div>

            <div className="relative hidden h-[430px] items-end justify-end lg:flex">
              <div className="absolute bottom-4 right-[-45px] h-[330px] w-[610px] rotate-[-1deg] rounded-[20px] border-[10px] border-[#172033] bg-[#eef2f7] shadow-[0_30px_70px_-25px_rgba(16,45,86,.45)]">
                <div className="h-8 rounded-t-[10px] bg-[#172033]" />
                <div className="grid h-[278px] grid-cols-[130px_1fr] overflow-hidden rounded-b-[10px] bg-white">
                  <div className="bg-[#102d56] p-3 text-white">
                    <div className="mb-6 flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-brand"><UtensilsCrossed size={14} /></span><span className="text-xs font-bold">Servio</span></div>
                    {["Tableau de bord", "Commandes", "Stock", "Menu", "Tables & QR"].map((n, i) => <div key={n} className={`mb-1.5 rounded-lg px-2 py-2 text-[9px] ${i === 0 ? "bg-brand" : "text-white/65"}`}>{n}</div>)}
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-bold text-[#173b72]">Bonjour, Restaurant Délice !</p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {[["Ventes du jour", "254 000 FCFA", "↗ 12%"], ["Commandes", "87", "↗ +8%"], ["Stock", "Forte demande", "12 alertes"]].map((k) => <div key={k[0]} className="rounded-lg border border-line p-2.5"><p className="text-[8px] text-muted">{k[0]}</p><p className="mt-1 text-[11px] font-bold">{k[1]}</p><p className="mt-1 text-[8px] font-bold text-emerald-600">{k[2]}</p></div>)}
                    </div>
                    <div className="mt-3 h-[150px] rounded-xl border border-line p-3">
                      <p className="text-[10px] font-bold">Ventes par heure</p>
                      <div className="mt-5 flex h-[85px] items-end gap-2 border-b border-line">
                        {[30, 38, 47, 61, 54, 72, 68, 82, 76, 88].map((h, i) => <div key={i} className="flex-1 rounded-t bg-brand/85" style={{ height: `${h}%` }} />)}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mx-auto h-5 w-[180px] rounded-b-xl bg-[#172033]" />
              </div>
              <div className="absolute bottom-8 left-0 z-10 h-[290px] w-[145px] rounded-[28px] border-[7px] border-[#172033] bg-white p-2 shadow-pop">
                <div className="mx-auto mb-2 h-4 w-12 rounded-b-lg bg-[#172033]" />
                <p className="text-[9px] font-bold text-[#173b72]">Commandes</p>
                {[["Burger Royal", "3 000 FCFA", "En préparation"], ["Pizza Maison", "4 500 FCFA", "Nouvelle"], ["Chawarma", "2 500 FCFA", "Prête"]].map((c, i) => <div key={c[0]} className="mt-2 rounded-lg border border-line p-2"><p className="text-[8px] font-bold">{c[0]}</p><p className="mt-1 text-[8px] text-muted">{c[1]}</p><button className={`mt-2 h-6 w-full rounded-md text-[7px] font-bold text-white ${i === 0 ? "bg-info" : i === 1 ? "bg-brand" : "bg-emerald-500"}`}>{c[2]}</button></div>)}
              </div>
            </div>
          </div>
        </section>

        <section id="fonctionnalites" className="relative z-10 mx-auto max-w-[1180px] px-4 pb-12 sm:px-6">
          <div className="grid overflow-hidden rounded-2xl border border-line bg-white shadow-[0_16px_50px_-32px_rgba(16,45,86,.35)] sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: Bell, title: "Commandes flexibles", text: "À table (QR code) ou à distance (mini-site)" },
              { icon: Boxes, title: "Stock en temps réel", text: "Suivez vos portions et évitez les ruptures" },
              { icon: TrendingUp, title: "Statistiques avancées", text: "Analysez vos ventes et vos marges" },
              { icon: Users, title: "Gestion d'équipe", text: "Attribuez des rôles à votre personnel" },
              { icon: Smartphone, title: "Support dédié", text: "Une équipe à votre écoute à tout moment" },
            ].map((f) => (
              <div key={f.title} className="border-b border-line px-5 py-5 text-center last:border-b-0 sm:nth-[2n]:border-r-0 sm:border-r lg:border-b-0 lg:last:border-r-0">
                <f.icon className="mx-auto text-[#173b72]" size={30} strokeWidth={1.8} />
                <h3 className="mt-3 text-sm font-bold text-[#173b72]">{f.title}</h3>
                <p className="mx-auto mt-1 max-w-[180px] text-xs leading-relaxed text-muted">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="a-propos" className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
          <div className="relative overflow-hidden rounded-[24px] bg-[#173b72] px-5 py-8 text-white sm:px-8 lg:flex lg:h-[150px] lg:items-center lg:px-10">
            <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand/20 blur-3xl" />
            <div className="relative flex-1">
              <p className="text-xl font-bold sm:text-2xl">Rejoignez des centaines de restaurants</p>
              <p className="mt-2 text-sm text-white/70">qui font confiance à Servio !</p>
            </div>
            <Link href="/dashboard" className="relative mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white sm:mt-0">Créer mon compte maintenant <ArrowRight size={17} /></Link>
            <div className="relative mt-8 hidden h-32 w-52 lg:mt-0 lg:block">
              <div className="absolute bottom-[-12px] right-0 h-28 w-28 rounded-full border-[8px] border-white/10 bg-brand/80" />
              <div className="absolute bottom-[-5px] right-12 h-28 w-28 rounded-t-[60px] rounded-b-[18px] bg-white/95" />
              <div className="absolute bottom-2 right-20 grid h-14 w-14 place-items-center rounded-full bg-brand text-white"><Check size={28} /></div>
            </div>
          </div>
        </section>
      </main>

      <footer id="faq" className="border-t border-line py-8 text-center text-xs text-muted">© {new Date().getFullYear()} Servio · une solution All-In-Tech</footer>
    </div>
  );
}
