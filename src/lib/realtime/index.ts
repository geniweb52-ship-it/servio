"use client";

import { useEffect, useState } from "react";
import { IS_MOCK, WS_URL } from "@/lib/config";
import { useSession } from "@/lib/auth/session";
import { local } from "@/lib/store/restaurant";
import type { Order } from "@/lib/types";

export type RealtimeStatus = "demo" | "connecting" | "live" | "offline";

/**
 * Connexion temps réel du personnel.
 * - Mode API  : Socket.IO, room `restaurant:{id}` → order.created / order.updated (voir docs/backend.md).
 * - Mode démo : synchronisation entre onglets via localStorage (aucune connexion réseau).
 */
export function useRealtime(): RealtimeStatus {
  const user = useSession((s) => s.user);
  const token = useSession((s) => s.token);
  const [status, setStatus] = useState<RealtimeStatus>(IS_MOCK ? "demo" : "connecting");

  useEffect(() => {
    if (IS_MOCK || !user?.restaurantId) return;
    let disposed = false;
    let cleanup = () => {};
    import("socket.io-client").then(({ io }) => {
      if (disposed) return;
      const socket = io(WS_URL, { auth: { token }, transports: ["websocket"] });
      socket.on("connect", () => { setStatus("live"); socket.emit("join", { room: `restaurant:${user.restaurantId}` }); });
      socket.on("disconnect", () => setStatus("offline"));
      socket.on("connect_error", () => setStatus("offline"));
      socket.on("order.created", (o: Order) => local.upsertOrder(o));
      socket.on("order.updated", (o: Order) => local.upsertOrder(o));
      cleanup = () => socket.disconnect();
    });
    return () => { disposed = true; cleanup(); };
  }, [user?.restaurantId, token]);

  return status;
}

/** Suivi d'une commande côté client (room `order:{id}`). */
export function useOrderChannel(orderId: string | undefined) {
  useEffect(() => {
    if (IS_MOCK || !orderId) return;
    let cleanup = () => {};
    let disposed = false;
    import("socket.io-client").then(({ io }) => {
      if (disposed) return;
      const socket = io(WS_URL, { transports: ["websocket"] });
      socket.on("connect", () => socket.emit("join", { room: `order:${orderId}` }));
      socket.on("order.updated", (o: Order) => local.upsertOrder(o));
      cleanup = () => socket.disconnect();
    });
    return () => { disposed = true; cleanup(); };
  }, [orderId]);
}
