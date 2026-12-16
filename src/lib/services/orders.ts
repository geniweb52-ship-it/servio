import { IS_MOCK } from "@/lib/config";
import { ApiError, http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { local, useServio } from "@/lib/store/restaurant";
import { useSession } from "@/lib/auth/session";
import type { Order, OrderChannel, OrderItem, OrderStatus, PaymentMethod, StockItem } from "@/lib/types";
import { uid } from "@/lib/utils";
import { mockDelay, nowIso } from "./_shared";

export interface PlaceOrderInput {
  channel: OrderChannel;
  tableId?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  note?: string;
  paymentMethod?: PaymentMethod;
  items: OrderItem[];
}

/** Construit la commande en démo (en prod, le serveur recalcule prix, stock et numéro). */
function buildOrder(input: PlaceOrderInput): Order {
  const s = useServio.getState();
  const at = nowIso();
  // prix toujours relus depuis le menu, jamais depuis le panier
  const items = input.items.map((i) => ({ ...i, unitPrice: s.dishes.find((d) => d.id === i.dishId)?.price ?? i.unitPrice }));
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const deliveryFee = input.channel === "livraison" ? s.restaurant.deliveryFee : 0;
  const table = input.tableId ? s.tables.find((t) => t.id === input.tableId) : undefined;
  return {
    id: uid("o"), number: s.nextOrderNumber, channel: input.channel,
    tableId: input.tableId, tableName: table?.name,
    customerName: input.customerName, customerPhone: input.customerPhone, deliveryAddress: input.deliveryAddress,
    note: input.note, paymentMethod: input.paymentMethod, items, subtotal, deliveryFee, total: subtotal + deliveryFee,
    status: "nouvelle", paid: false, createdAt: at, updatedAt: at,
  };
}

/**
 * Mode API : relit les commandes (en cours + du jour) et le stock, décompté côté serveur.
 * Appelé au chargement puis toutes les 15 s tant que le temps réel (Socket.IO, étape 6) n'est pas là.
 */
export async function syncOrders() {
  if (IS_MOCK) return;
  const [orders, stock] = await Promise.all([
    http.get<Order[]>(endpoints.orders.list),
    http.get<StockItem[]>(endpoints.stock.items),
  ]);
  local.replace({ orders, stock });
}

/** Après une vente ou une annulation, le stock a bougé côté serveur : on le relit sans bloquer l'écran. */
function refreshStock() {
  http.get<StockItem[]>(endpoints.stock.items).then((stock) => local.replace({ stock })).catch(() => {});
}

/** Commande client (QR table ou mini-site) — route publique. */
export async function placePublicOrder(slug: string, input: PlaceOrderInput): Promise<Order> {
  if (IS_MOCK) {
    await mockDelay(500);
    const order = buildOrder(input);
    local.upsertOrder(order);
    local.deductForOrder(order);
    return order;
  }
  const order = await http.post<Order>(endpoints.public.order(slug), input);
  local.upsertOrder(order);
  return order;
}

/** Commande saisie en caisse, éventuellement encaissée immédiatement. */
export async function placeStaffOrder(input: PlaceOrderInput, payment?: { method: PaymentMethod; cashReceived?: number }): Promise<Order> {
  const cashier = useSession.getState().user?.name;
  if (IS_MOCK) {
    await mockDelay(400);
    const base = buildOrder(input);
    const order: Order = payment ? { ...base, paid: true, paymentMethod: payment.method, cashReceived: payment.cashReceived, cashierName: cashier } : { ...base, cashierName: cashier };
    local.upsertOrder(order);
    local.deductForOrder(order, cashier);
    return order;
  }
  // Une seule requête : commande et encaissement sont enregistrés ensemble, ou pas du tout.
  const order = await http.post<Order>(endpoints.orders.create, { ...input, items: input.items.map(({ dishId, quantity, note }) => ({ dishId, quantity, note })), payment });
  local.upsertOrder(order);
  refreshStock();
  return order;
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  const order = useServio.getState().orders.find((o) => o.id === id);
  if (!order) return;
  const at = nowIso();
  const next: Order = {
    ...order, status, updatedAt: at,
    acceptedAt: status === "preparation" ? at : order.acceptedAt,
    readyAt: status === "prete" ? at : order.readyAt,
  };
  local.upsertOrder(next); // optimiste : la cuisine ne doit jamais attendre
  if (IS_MOCK) return next;
  try {
    const saved = await http.patch<Order>(endpoints.orders.status(id), { status });
    local.upsertOrder(saved);
    if (status === "annulee") refreshStock();
    return saved;
  } catch (e) {
    local.upsertOrder(order);
    // Changée sur un autre écran entre-temps : on affiche son état réel.
    if (e instanceof ApiError && e.status === 409) syncOrders().catch(() => {});
    throw e;
  }
}

export async function payOrder(id: string, method: PaymentMethod, cashReceived?: number): Promise<Order> {
  const order = useServio.getState().orders.find((o) => o.id === id);
  if (!order) throw new Error("Commande introuvable");
  if (IS_MOCK) {
    await mockDelay(400);
    const next: Order = { ...order, paid: true, paymentMethod: method, cashReceived, cashierName: useSession.getState().user?.name, updatedAt: nowIso() };
    local.upsertOrder(next);
    return next;
  }
  try {
    const saved = await http.post<Order>(endpoints.orders.payment(id), { method, cashReceived: method === "especes" ? cashReceived : undefined });
    local.upsertOrder(saved);
    return saved;
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) syncOrders().catch(() => {});
    throw e;
  }
}
