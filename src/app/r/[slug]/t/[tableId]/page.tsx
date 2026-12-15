"use client";

import { useParams } from "next/navigation";
import { ClientMenu } from "@/components/client-menu";

/** Menu ouvert en scannant le QR code collé sur une table. */
export default function TableMenuPage() {
  const { slug, tableId } = useParams<{ slug: string; tableId: string }>();
  return <ClientMenu slug={slug} tableId={tableId} />;
}
