"use client";

/** Cache client de l'espace super-admin (plateforme All-In-Tech). */
import { create } from "zustand";
import { TRIAL_DAYS } from "@/lib/catalog";
import { createJSONStorage, persist } from "zustand/middleware";
import { IS_MOCK } from "@/lib/config";
import type { Invoice, Plan, PlatformRestaurant, PlatformUser } from "@/lib/types";
import { buildInvoices, seedPlans, seedPlatformRestaurants, seedPlatformUsers } from "@/lib/mock/platform";

export interface PlatformSettings {
  platformName: string;
  supportPhone: string;
  supportEmail: string;
  trialDays: number;
  graceDays: number;
  allowSelfSignup: boolean;
  maintenanceMode: boolean;
}

export interface PlatformState {
  restaurants: PlatformRestaurant[];
  plans: Plan[];
  users: PlatformUser[];
  invoices: Invoice[];
  settings: PlatformSettings;
}

const defaultSettings: PlatformSettings = {
  platformName: "SERVIO",
  supportPhone: "77 999 00 00",
  supportEmail: "support@allintech.sn",
  trialDays: TRIAL_DAYS,
  graceDays: 7,
  allowSelfSignup: true,
  maintenanceMode: false,
};

const demo = (): PlatformState => ({
  restaurants: seedPlatformRestaurants,
  plans: seedPlans,
  users: seedPlatformUsers,
  invoices: buildInvoices(),
  settings: defaultSettings,
});

export const usePlatform = create<PlatformState>()(
  persist(() => (IS_MOCK ? demo() : { restaurants: [], plans: [], users: [], invoices: [], settings: defaultSettings }), {
    name: "servio-platform-v2",
    storage: createJSONStorage(() => (IS_MOCK ? localStorage : sessionStorage)),
    skipHydration: !IS_MOCK,
  }),
);

export function resetPlatformDemo() {
  usePlatform.setState(demo());
}
