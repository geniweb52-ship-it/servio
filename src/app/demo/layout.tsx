import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Démo de l'application",
  description: "Essayez SERVIO sans compte : tableau de bord, commandes, caisse, cuisine et stock d'un restaurant fictif.",
};

export default function DemoLayout({ children }: { children: ReactNode }) {
  return children;
}
