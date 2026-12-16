import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";
import { ConfirmHost } from "@/components/ui/confirm";
import { ErrorReporter } from "@/components/error-reporter";
import { DemoScope } from "@/components/layout/demo-banner";

export const metadata: Metadata = {
  // URL publique du site (aperçus de partage). À définir en production via NEXT_PUBLIC_SITE_URL.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "SERVIO — La plateforme tout-en-un pour votre restaurant",
    template: "%s · SERVIO",
  },
  description:
    "SERVIO, par All-In-Tech : stock en portions, commandes QR sur table, mini-site de commande, caisse, écran cuisine et statistiques pour restaurants, fast-foods et maquis.",
};

export const viewport: Viewport = {
  themeColor: "#10264f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="font-sans antialiased">
        {children}
        <Toaster />
        <ConfirmHost />
        <ErrorReporter />
        <DemoScope />
      </body>
    </html>
  );
}
