import Link from "next/link";
import { ArrowLeft, UtensilsCrossed } from "lucide-react";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-canvas px-5">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="relative max-w-md text-center">
        <Link href="/" className="inline-block"><Logo size="sm" /></Link>
        <div className="mx-auto mt-10 grid h-20 w-20 place-items-center rounded-3xl bg-brand-50 text-brand-700">
          <UtensilsCrossed size={34} />
        </div>
        <p className="mt-6 font-display text-6xl font-extrabold tracking-tight text-navy">404</p>
        <h1 className="mt-2 font-display text-xl font-extrabold text-navy">Ce plat n&apos;est pas au menu</h1>
        <p className="mt-2 text-muted">La page demandée n&apos;existe pas ou a été déplacée.</p>
        <Link href="/" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-navy px-6 text-sm font-bold text-white hover:bg-navy-800">
          <ArrowLeft size={16} /> Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
