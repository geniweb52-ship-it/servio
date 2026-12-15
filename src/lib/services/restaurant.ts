import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { demoState, local, useServio } from "@/lib/store/restaurant";
import type { Restaurant, StaffMember } from "@/lib/types";
import { uid } from "@/lib/utils";
import { mockDelay, nowIso } from "./_shared";

export async function updateRestaurant(patch: Partial<Restaurant>) {
  if (IS_MOCK) { await mockDelay(); local.updateRestaurant(patch); return; }
  const r = await http.patch<Restaurant>(endpoints.restaurant.current, patch);
  local.updateRestaurant(r);
}

/** Ouverture / fermeture rapide du service (instantané dans l'interface). */
export async function setOpen(isOpen: boolean) {
  const prev = useServio.getState().restaurant.isOpen;
  local.updateRestaurant({ isOpen });
  if (IS_MOCK) return;
  try { await http.patch(endpoints.restaurant.current, { isOpen }); } catch (e) { local.updateRestaurant({ isOpen: prev }); throw e; }
}

/* ---------- Équipe ---------- */

export async function saveMember(m: Omit<StaffMember, "id" | "createdAt"> & { id?: string }) {
  if (IS_MOCK) {
    await mockDelay();
    const existing = useServio.getState().team.find((x) => x.id === m.id);
    local.upsert("team", { ...existing, ...m, id: m.id ?? uid("u"), createdAt: existing?.createdAt ?? nowIso() } as StaffMember);
    return;
  }
  const saved = m.id ? await http.patch<StaffMember>(endpoints.team.one(m.id), m) : await http.post<StaffMember>(endpoints.team.list, m);
  local.upsert("team", saved);
}

export async function removeMember(id: string) {
  if (IS_MOCK) { await mockDelay(); local.remove("team", id); return; }
  await http.delete(endpoints.team.one(id));
  local.remove("team", id);
}

/* ---------- Démo ---------- */

export function resetDemo() {
  useServio.setState(demoState());
}
