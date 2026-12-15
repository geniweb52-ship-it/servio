"use client";

import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { can, roleHome, type Permission } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { useServio } from "@/lib/store/restaurant";

/** Contrôle d'accès à l'intérieur d'un espace : affiche un message clair plutôt qu'une page vide. */
export function Require({ perm, children }: { perm: Permission; children: ReactNode }) {
  const user = useSession((s) => s.user);
  const restaurant = useServio((s) => s.restaurant);
  if (can(user?.role, perm, restaurant)) return <>{children}</>;
  return (
    <Card className="mx-auto mt-6 max-w-xl">
      <EmptyState
        icon={<Lock size={22} />}
        title="Accès réservé"
        text="Votre rôle ne permet pas d'ouvrir cette page. Demandez au gérant du restaurant si vous pensez que c'est une erreur."
        action={<LinkButton href={user ? roleHome[user.role] : "/connexion"} variant="secondary">Retour à mon espace</LinkButton>}
      />
    </Card>
  );
}
