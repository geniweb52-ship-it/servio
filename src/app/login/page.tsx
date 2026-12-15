import { redirect } from "next/navigation";

/** Ancienne URL conservée : redirige vers /connexion. */
export default function LegacyLogin() {
  redirect("/connexion");
}
