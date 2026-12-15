"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { setAccessToken } from "@/lib/api/client";
import type { Role } from "@/lib/types";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  restaurantId?: string;
  restaurantName?: string;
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
      name: "servio-session",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (s) => { if (s?.token) setAccessToken(s.token); },
    },
  ),
);
