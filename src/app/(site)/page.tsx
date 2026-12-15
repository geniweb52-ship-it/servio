import type { Metadata } from "next";
import { LandingHero } from "@/components/landing/hero";
import { CtaSection, FaqSection, FeaturesSection, ProblemSection, ScreensSection, WhySection } from "@/components/landing/sections";
import { StepsSection } from "@/components/landing/steps";

const title = "SERVIO · La gestion de restaurant, enfin simplifiée";
const description =
  "Commandes sur place, par QR code et à distance, stock en portions, menu, cuisine et rapports : SERVIO réunit la gestion de votre restaurant sur une seule plateforme. Essai gratuit de 3 jours.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "fr_SN", siteName: "SERVIO", title, description, url: "/" },
  twitter: { card: "summary_large_image", title, description },
};

export default function HomePage() {
  return (
    <>
      <LandingHero />
      <ProblemSection />
      <FeaturesSection />
      <StepsSection />
      <ScreensSection />
      <WhySection />
      <CtaSection />
      <FaqSection />
    </>
  );
}
