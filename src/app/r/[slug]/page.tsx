"use client";

import { useParams } from "next/navigation";
import { ClientMenu } from "@/components/client-menu";

/** Mini-site : commande à distance (à emporter / livraison). */
export default function RemoteMenuPage() {
  const { slug } = useParams<{ slug: string }>();
  return <ClientMenu slug={slug} />;
}
