"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { IS_MOCK, WS_URL } from "@/lib/config";
import { useSession } from "@/lib/auth/session";
import { local } from "@/lib/store/restaurant";
import { syncOrders } from "@/lib/services/orders";
import type { Order, StockItem } from "@/lib/types";
import { toast } from "@/components/ui";

export type RealtimeStatus = "demo" | "connecting" | "live" | "offline";

/** État partagé : le rafraîchissement de secours (RoleGuard) ne tourne que si le direct est coupé. */
export const useRealtimeStatus = create<{ status: RealtimeStatus }>(() => ({ status: IS_MOCK ? "demo" : "connecting" }));
const setStatus = (status: RealtimeStatus) => useRealtimeStatus.setState({ status });

/** Une seule connexion par onglet, partagée par tous les composants qui l'utilisent. */
let users = 0;
let socket: { disconnect(): void } | null = null;
/** Compte et jeton de la connexion ouverte : s'ils changent (autre compte, nouveau jeton), on la rouvre. */
let socketKey = "";
let disposeTimer: number | undefined;

function open() {
  let wasLive = false;
  let disposed = false;
  import("socket.io-client").then(({ io }) => {
    if (disposed) return;
    // Le jeton est relu à chaque (re)connexion : le serveur place lui-même l'employé dans la salle de SON restaurant.
    const s = io(WS_URL, { auth: (cb) => cb({ token: useSession.getState().token ?? "" }), transports: ["websocket"] });
    s.on("connect", () => {
      setStatus("live");
      // Après une coupure, on rattrape ce qui a pu être manqué.
      if (wasLive) syncOrders().catch(() => {});
      wasLive = true;
    });
    s.on("disconnect", (reason) => {
      setStatus("offline");
      // Coupé par le serveur (accès révoqué, abonnement bloqué) : une requête HTTP déclenche l'écran adapté.
      if (reason === "io server disconnect") syncOrders().catch(() => {});
    });
    s.on("connect_error", () => setStatus("offline"));
    s.on("order.created", (o: Order) => local.upsertOrder(o));
    s.on("order.updated", (o: Order) => local.upsertOrder(o));
    s.on("stock.updated", (items: StockItem[]) => items.forEach((i) => local.upsert("stock", i)));
    s.on("stock.low", (items: StockItem[]) => {
      const role = useSession.getState().user?.role;
      if (role !== "gerant" && role !== "manager") return;
      items.forEach((i) => toast.warning(`Stock bas : ${i.name}`, { text: `Il reste ${i.quantity} ${i.unit} (seuil : ${i.alertThreshold} ${i.unit}).` }));
    });
    socket = s;
  });
  socket = { disconnect: () => { disposed = true; } };
}

/**
 * Connexion temps réel du personnel.
 * - Mode API  : Socket.IO → order.created / order.updated / stock.updated / stock.low (voir docs/backend.md).
 * - Mode démo : pas de connexion réseau.
 */
export function useRealtime(): RealtimeStatus {
  const restaurantId = useSession((s) => s.user?.restaurantId);
  const token = useSession((s) => s.token);
  const status = useRealtimeStatus((s) => s.status);

  useEffect(() => {
    if (IS_MOCK || !restaurantId || !token) return;
    users += 1;
    window.clearTimeout(disposeTimer);
    const key = `${restaurantId}:${token}`;
    if (socket && socketKey !== key) { socket.disconnect(); socket = null; }
    if (!socket) { socketKey = key; setStatus("connecting"); open(); }
    return () => {
      users -= 1;
      // Laisse le temps à la page suivante de reprendre la connexion (navigation caisse ↔ tableau de bord).
      disposeTimer = window.setTimeout(() => {
        if (users > 0) return;
        socket?.disconnect();
        socket = null;
        setStatus("connecting");
      }, 1_000);
    };
  }, [restaurantId, token]);

  return status;
}

/**
 * Suivi d'une commande côté client (room `order:{id}`), sans compte.
 * Renvoie true tant que le direct fonctionne : la page espace alors son rafraîchissement de secours.
 */
export function useOrderChannel(orderId: string | undefined) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (IS_MOCK || !orderId) return;
    let cleanup = () => {};
    let disposed = false;
    import("socket.io-client").then(({ io }) => {
      if (disposed) return;
      const s = io(WS_URL, { transports: ["websocket"] });
      s.on("connect", () => {
        s.timeout(5_000).emit("join", { room: `order:${orderId}` }, (err: Error | null, res?: { ok: boolean }) => setLive(!err && !!res?.ok));
      });
      s.on("disconnect", () => setLive(false));
      s.on("order.updated", (o: Order) => local.upsertOrder(o));
      cleanup = () => s.disconnect();
    });
    return () => { disposed = true; cleanup(); setLive(false); };
  }, [orderId]);
  return live;
}
