import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="text-sm font-semibold text-brand">Erreur 404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Cette page est introuvable</h1>
        <p className="mt-2 text-sm text-muted">Retournez au tableau de bord pour continuer.</p>
        <Link href="/dashboard" className="mt-6 inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-white">
          Retour au tableau de bord
        </Link>
      </div>
    </main>
  );
}
