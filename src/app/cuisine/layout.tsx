import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RoleGuard } from "@/components/layout/guard";

export const metadata: Metadata = { title: "Écran cuisine" };

export default function KitchenLayout({ children }: { children: ReactNode }) {
  return <RoleGuard perm="kitchen.use">{children}</RoleGuard>;
}
