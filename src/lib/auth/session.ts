"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { setAccessToken } from "@/lib/api/client";
import { IS_DEMO } from "@/lib/config";
import type { Role } from "@/lib/types";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  restaurantId?: string;
  restaurantName?: string;
  /** Mot de passe temporaire donné par All-In-Tech : à changer avant tout. */
  mustChangePassword?: boolean;
  /** Mode support d'All-In-Tech (lecture seule) : nom de l'admin et fin de la session. */
  support?: { adminName: string; expiresAt: string };
}

interface SessionState {
  user: SessionUser | null;
  token: string | null;
  setSession: (user: SessionUser, token: string | null) => void;
  clear: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setSession: (user, token) => { setAccessToken(token); set({ user, token }); },
      clear: () => { setAccessToken(null); set({ user: null, token: null }); },
    }),
    {
      // Démo de l'accueil : session fictive propre à l'onglet, qui n'écrase jamais une vraie session.
      name: IS_DEMO ? "servio-tryout-session" : "servio-session",
      storage: createJSONStorage(() => (IS_DEMO ? sessionStorage : localStorage)),
      onRehydrateStorage: () => (s) => { if (s?.token) setAccessToken(s.token); },
    },
  ),
);
