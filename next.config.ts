import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permet de lancer un second serveur de dev sans partager le dossier .next (ex. NEXT_DIST_DIR=.next-preview).
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
