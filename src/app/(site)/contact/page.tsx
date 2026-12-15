import type { Metadata } from "next";
import { Clock, Mail, MapPin } from "lucide-react";
import { PageHero } from "@/components/site/blocks";
import { COMPANY } from "@/components/site/content";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Une question sur SERVIO, une démonstration ou un accompagnement ? Écrivez à l'équipe All-In-Tech.",
};

export default function ContactPage() {
  const infos = [
    { icon: Mail, label: "E-mail", value: COMPANY.email, href: `mailto:${COMPANY.email}` },
    { icon: MapPin, label: "Adresse", value: COMPANY.city },
    { icon: Clock, label: "Horaires", value: COMPANY.hours },
  ];
  return (
    <>
      <PageHero eyebrow="Contact" title="Parlons de votre restaurant" text="Une question, une démonstration ou un accompagnement pour démarrer ? Écrivez-nous, nous vous répondons rapidement." />
      <section className="mx-auto grid max-w-[1100px] gap-6 px-4 pb-20 sm:px-6 sm:pb-28 lg:grid-cols-[1fr_1.6fr]">
        <aside className="relative overflow-hidden rounded-[28px] bg-navy p-7 text-white sm:p-9">
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-brand/25 blur-3xl" />
          <h2 className="font-display text-2xl font-extrabold">All-In-Tech</h2>
          <p className="mt-2 text-sm text-white/65">L&apos;équipe derrière SERVIO.</p>
          <ul className="relative mt-8 space-y-5">
            {infos.map((i) => (
              <li key={i.label} className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-brand"><i.icon size={18} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/45">{i.label}</p>
                  {i.href ? <a href={i.href} className="font-semibold hover:text-brand">{i.value}</a> : <p className="font-semibold">{i.value}</p>}
                </div>
              </li>
            ))}
          </ul>
        </aside>
        <ContactForm />
      </section>
    </>
  );
}
