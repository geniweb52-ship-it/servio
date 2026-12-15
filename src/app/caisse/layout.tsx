import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RoleGuard } from "@/components/layout/guard";

export const metadata: Metadata = { title: "Caisse" };

export default function CashierLayout({ children }: { children: ReactNode }) {
  return <RoleGuard perm="pos.use">{children}</RoleGuard>;
}
