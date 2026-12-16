"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bike, Clock, Flame, MapPin, Minus, Phone, Plus, Search, ShoppingBag, UtensilsCrossed, X, ChevronRight, Trash2 } from "lucide-react";
import { Button, DishImage, Field, Input, Textarea, toast } from "@/components/ui";
import { useHydrated } from "@/lib/hooks";
import { dishCapacity } from "@/lib/domain/stock";
import { useServio } from "@/lib/store/restaurant";
import { placePublicOrder, type PlaceOrderInput } from "@/lib/services/orders";
import { loadPublicMenu, rememberOrder, saveCustomer, type PublicMenuStatus } from "@/lib/services/public";
import { ApiError, errorMessage } from "@/lib/api/client";
import type { Dish, OrderChannel, PaymentMethod } from "@/lib/types";
import { cn, fcfa } from "@/lib/utils";

interface CartLine { dishId: string; quantity: number; note?: string }

export function ClientMenu({ slug, tableId }: { slug: string; tableId?: string }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const { restaurant, dishes, categories, stock, tables } = useServio();
  const table = tableId ? tables.find((t) => t.id === tableId) : undefined;
  const isTable = !!tableId;

  const cartKey = `servio-cart-${slug}-${tableId ?? "remote"}`;
  const [cart, setCart] = useState<CartLine[]>([]);
  const [channel, setChannel] = useState<OrderChannel>(isTable ? "table" : "emporter");
  const [openDish, setOpenDish] = useState<Dish | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [q, setQ] = useState("");
  const [activeCat, setActiveCat] = useState<string>("");
  const [status, setStatus] = useState<PublicMenuStatus | "chargement">("chargement");
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  // Menu chargé depuis le serveur à chaque visite (prix et disponibilités à jour)
  const reload = () => loadPublicMenu(slug, tableId).then(setStatus);
  useEffect(() => { setStatus("chargement"); void loadPublicMenu(slug, tableId).then(setStatus); }, [slug, tableId]);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Panier conservé pendant la session
  useEffect(() => { try { setCart(JSON.parse(sessionStorage.getItem(cartKey) || "[]")); } catch {} }, [cartKey]);
  useEffect(() => { if (hydrated) sessionStorage.setItem(cartKey, JSON.stringify(cart)); }, [cart, cartKey, hydrated]);

  useEffect(() => {
    if (!isTable && !restaurant.acceptsTakeaway && restaurant.acceptsDelivery) setChannel("livraison");
  }, [isTable, restaurant.acceptsTakeaway, restaurant.acceptsDelivery]);

  const visible = dishes.filter((d) => d.active && (!q || `${d.name} ${d.description}`.toLowerCase().includes(q.toLowerCase())));
  const cats = [...categories].sort((a, b) => a.position - b.position).filter((c) => visible.some((d) => d.categoryId === c.id));
  const populars = !q ? visible.filter((d) => d.popular && dishCapacity(d, stock) > 0) : [];

  // Scrollspy des catégories
  useEffect(() => {
    if (!hydrated) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActiveCat(top.target.id.replace("cat-", ""));
      },
      { rootMargin: "-120px 0px -60% 0px" },
    );
    Object.values(sectionRefs.current).forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [hydrated, cats.length, q]);

  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-cat="${activeCat}"]`);
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [activeCat]);

  const qtyInCart = (id: string) => cart.filter((l) => l.dishId === id).reduce((s, l) => s + l.quantity, 0);
  const capacityLeft = (d: Dish) => dishCapacity(d, stock) - qtyInCart(d.id);

  const lines = cart
    .map((l) => ({ ...l, dish: dishes.find((d) => d.id === l.dishId) }))
    .filter((l): l is CartLine & { dish: Dish } => !!l.dish);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const subtotal = lines.reduce((s, l) => s + l.quantity * l.dish.price, 0);
  const fee = channel === "livraison" ? restaurant.deliveryFee : 0;

  const add = (dish: Dish, quantity: number, note?: string) => {
    setCart((c) => {
      const idx = c.findIndex((l) => l.dishId === dish.id && (l.note ?? "") === (note ?? ""));
      if (idx >= 0) return c.map((l, i) => (i === idx ? { ...l, quantity: l.quantity + quantity } : l));
      return [...c, { dishId: dish.id, quantity, note: note || undefined }];
    });
  };

  const send = async (info: Omit<PlaceOrderInput, "channel" | "tableId" | "items">) => {
    let order;
    try {
      order = await placePublicOrder(slug, {
        channel, tableId, ...info,
        // le prix envoyé est ignoré par le serveur, qui le relit dans le menu
        items: lines.map((l) => ({ dishId: l.dishId, name: l.dish.name, unitPrice: l.dish.price, quantity: l.quantity, note: l.note })),
      });
    } catch (e) {
      // Plat épuisé ou retiré entre-temps : on rafraîchit le menu pour afficher les vraies disponibilités
      if (e instanceof ApiError && e.status === 409) void reload();
      throw e;
    }
    rememberOrder(slug, order.id);
    setCart([]); sessionStorage.removeItem(cartKey);
    router.push(`/r/${slug}/commande/${order.id}`);
  };

  if (!hydrated || status === "chargement") return <MenuSkeleton />;

  if (status === "indisponible" || status === "erreur") {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-lg font-semibold">{status === "indisponible" ? "Commande en ligne indisponible" : "Connexion impossible"}</p>
          <p className="mt-1 text-sm text-muted">{status === "indisponible" ? "Ce restaurant ne prend pas de commandes en ligne pour le moment." : "Vérifiez votre connexion internet, puis réessayez."}</p>
          {status === "erreur" && <Button className="mt-4" onClick={() => { setStatus("chargement"); void reload(); }}>Réessayer</Button>}
        </div>
      </div>
    );
  }

  if (status === "introuvable" || restaurant.slug !== slug || (isTable && !table)) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-lg font-semibold">{isTable ? "QR code invalide" : "Restaurant introuvable"}</p>
          <p className="mt-1 text-sm text-muted">{isTable ? "Cette table n'existe plus. Demandez au personnel." : "Vérifiez le lien qui vous a été partagé."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface lg:bg-canvas">
      {/* En-tête */}
      <div className="relative h-36 overflow-hidden sm:h-44" style={{ background: `linear-gradient(135deg, ${restaurant.logoColor}, ${restaurant.logoColor}cc 55%, #14120f)` }}>
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "18px 18px" }} />
      </div>

      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[1fr_380px] lg:gap-8 lg:px-8">
        <div className="min-w-0">
          <div className="relative -mt-10 px-4 sm:px-6 lg:px-0">
            <div className="rounded-3xl bg-surface p-5 shadow-pop sm:p-6">
              <div className="flex items-start gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-xl font-semibold text-white shadow-soft" style={{ background: restaurant.logoColor }}>{restaurant.name[0]}</div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{restaurant.name}</h1>
                  <p className="text-sm text-muted">{restaurant.tagline}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span className={cn("inline-flex items-center gap-1.5 font-medium", restaurant.isOpen ? "text-ok" : "text-bad")}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />{restaurant.isOpen ? "Ouvert" : "Fermé"}
                    </span>
                    <span className="inline-flex items-center gap-1"><Clock size={12} />{restaurant.openingHours}</span>
                    <span className="inline-flex items-center gap-1"><MapPin size={12} />{restaurant.address}</span>
                  </div>
                </div>
              </div>

              {isTable ? (
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white"><UtensilsCrossed size={18} /></span>
                  <div>
                    <p className="text-sm font-semibold text-ink">Vous êtes à la {table!.name}</p>
                    <p className="text-xs text-ink-2">Commandez ici, on vous sert à table.</p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-line-2 p-1">
                  {([["emporter", "À emporter", ShoppingBag, restaurant.acceptsTakeaway], ["livraison", "Livraison", Bike, restaurant.acceptsDelivery]] as const).map(([c, label, Icon, enabled]) => (
                    <button
                      key={c} disabled={!enabled} onClick={() => setChannel(c)}
                      className={cn("flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium transition disabled:opacity-40", channel === c ? "bg-surface shadow-soft" : "text-ink-2")}
                    >
                      <Icon size={16} /> {label}
                      {c === "livraison" && enabled && <span className="text-xs text-muted">+{fcfa(restaurant.deliveryFee)}</span>}
                    </button>
                  ))}
                </div>
              )}
              {!restaurant.isOpen && <p className="mt-4 rounded-xl bg-bad-50 px-4 py-3 text-sm text-bad">Le restaurant est fermé pour le moment. Vous pouvez consulter le menu.</p>}
            </div>
          </div>

          {/* Recherche + catégories */}
          <div className="sticky top-0 z-20 mt-4 border-b border-line bg-surface/90 backdrop-blur-md lg:rounded-b-2xl lg:bg-canvas/90">
            <div className="px-4 pt-3 sm:px-6 lg:px-0">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un plat…" className="h-11 rounded-2xl border-transparent bg-line-2 pl-10 focus:bg-surface" />
              </div>
            </div>
            <div ref={tabsRef} className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-3 sm:px-6 lg:px-0">
              {cats.map((c) => (
                <button
                  key={c.id} data-cat={c.id}
                  onClick={() => sectionRefs.current[c.id]?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className={cn("h-9 shrink-0 rounded-full px-4 text-sm font-medium transition", (activeCat || cats[0]?.id) === c.id ? "bg-ink text-white" : "bg-line-2 text-ink-2 hover:bg-line")}
                >{c.name}</button>
              ))}
            </div>
          </div>

          <div className="px-4 pb-32 pt-5 sm:px-6 lg:px-0 lg:pb-16">
            {populars.length > 0 && (
              <section className="mb-8">
                <h2 className="mb-3 flex items-center gap-1.5 text-lg font-semibold tracking-tight"><Flame size={18} className="text-brand" /> Les plus demandés</h2>
                <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
                  {populars.map((d) => (
                    <button key={d.id} onClick={() => setOpenDish(d)} className="w-44 shrink-0 text-left">
                      <DishImage name={d.name} image={d.image} className="h-32 w-44" rounded="rounded-2xl" />
                      <p className="mt-2 truncate text-sm font-semibold">{d.name}</p>
                      <p className="text-sm text-muted tabular">{fcfa(d.price)}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {cats.length === 0 && <p className="py-16 text-center text-sm text-muted">Aucun plat ne correspond à « {q} ».</p>}

            {cats.map((c) => (
              <section key={c.id} id={`cat-${c.id}`} ref={(el) => { sectionRefs.current[c.id] = el; }} className="mb-8 scroll-mt-36">
                <h2 className="mb-3 text-lg font-semibold tracking-tight">{c.name}</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {visible.filter((d) => d.categoryId === c.id).map((d) => {
                    const soldOut = dishCapacity(d, stock) <= 0;
                    const inCart = qtyInCart(d.id);
                    return (
                      <button
                        key={d.id} disabled={soldOut} onClick={() => setOpenDish(d)}
                        className={cn("group flex gap-3 rounded-2xl border border-line bg-surface p-3 text-left transition", soldOut ? "opacity-55" : "hover:border-ink/20 hover:shadow-soft active:scale-[0.99]", inCart > 0 && "border-brand/40 ring-1 ring-brand/20")}
                      >
                        <div className="flex min-w-0 flex-1 flex-col py-0.5">
                          <p className="font-semibold leading-snug">{inCart > 0 && <span className="mr-1 text-brand tabular">{inCart}×</span>}{d.name}</p>
                          <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{d.description}</p>
                          <p className="mt-auto pt-2 text-[15px] font-semibold tabular">{soldOut ? <span className="text-sm font-medium text-bad">Épuisé</span> : fcfa(d.price)}</p>
                        </div>
                        <div className="relative shrink-0">
                          <DishImage name={d.name} image={d.image} className="h-24 w-24 sm:h-28 sm:w-28" />
                          {!soldOut && (
                            <span className="absolute -bottom-1.5 -right-1.5 grid h-8 w-8 place-items-center rounded-full border-2 border-surface bg-ink text-white shadow-soft transition group-hover:bg-brand">
                              <Plus size={16} />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            <p className="pt-4 text-center text-xs text-muted">Propulsé par <b className="font-semibold text-ink-2">Servio</b></p>
          </div>
        </div>

        {/* Panier desktop */}
        <aside className="hidden lg:block">
          <div className="sticky top-6 mt-6 rounded-3xl border border-line bg-surface shadow-soft">
            <Cart
              lines={lines} channel={channel} subtotal={subtotal} fee={fee} isTable={isTable}
              tableName={table?.name}
              disabled={!restaurant.isOpen}
              setCart={setCart} capacityLeft={capacityLeft}
              onSubmit={send}
            />
          </div>
        </aside>
      </div>

      {/* Barre panier mobile */}
      {count > 0 && !cartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-30 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden animate-in">
          <button onClick={() => setCartOpen(true)} className="flex h-14 w-full items-center gap-3 rounded-2xl bg-ink px-4 text-white shadow-pop active:scale-[0.99]">
            <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-brand px-2 text-sm font-semibold tabular">{count}</span>
            <span className="flex-1 text-left font-medium">Voir le panier</span>
            <span className="font-semibold tabular">{fcfa(subtotal + fee)}</span>
            <ChevronRight size={18} className="text-white/60" />
          </button>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 animate-in" onClick={() => setCartOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-surface animate-sheet">
            <div className="sticky top-0 z-10 flex justify-center bg-surface pt-2.5"><span className="h-1 w-10 rounded-full bg-line" /></div>
            <Cart
              lines={lines} channel={channel} subtotal={subtotal} fee={fee} isTable={isTable}
              tableName={table?.name}
              disabled={!restaurant.isOpen}
              setCart={setCart} capacityLeft={capacityLeft} onClose={() => setCartOpen(false)}
              onSubmit={send}
            />
          </div>
        </div>
      )}

      {openDish && <DishSheet dish={openDish} maxQty={capacityLeft(openDish)} onClose={() => setOpenDish(null)} onAdd={(qty, note) => { add(openDish, qty, note); setOpenDish(null); }} />}
    </div>
  );
}

/* ---------- Fiche plat ---------- */
function DishSheet({ dish, maxQty, onClose, onAdd }: { dish: Dish; maxQty: number; onClose: () => void; onAdd: (qty: number, note?: string) => void }) {
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const limit = Math.max(0, Math.min(maxQty, 20));
  useEffect(() => {
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-ink/45 animate-in" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-t-3xl bg-surface shadow-pop animate-sheet sm:rounded-3xl sm:animate-in">
        <button onClick={onClose} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-soft" aria-label="Fermer"><X size={18} /></button>
        <DishImage name={dish.name} image={dish.image} className="h-56 w-full" rounded="rounded-none" />
        <div className="p-5">
          <h3 className="text-xl font-semibold tracking-tight">{dish.name}</h3>
          <p className="mt-1 text-sm text-muted">{dish.description}</p>
          <p className="mt-2 text-lg font-semibold tabular">{fcfa(dish.price)}</p>
          <Field label="Une précision ?" className="mt-5">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. sans piment, sauce à part…" className="min-h-16" />
          </Field>
          {limit < 20 && <p className="mt-2 text-xs text-warn">Plus que {limit} disponible{limit > 1 ? "s" : ""}.</p>}
          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center rounded-2xl border border-line">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-12 place-items-center text-ink-2 disabled:opacity-30" disabled={qty <= 1} aria-label="Moins"><Minus size={18} /></button>
              <span className="w-8 text-center text-lg font-semibold tabular">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(limit, q + 1))} className="grid h-12 w-12 place-items-center text-ink-2 disabled:opacity-30" disabled={qty >= limit} aria-label="Plus"><Plus size={18} /></button>
            </div>
            <Button size="lg" className="h-12 flex-1 rounded-2xl" disabled={limit <= 0} onClick={() => onAdd(qty, note.trim())}>
              Ajouter · <span className="tabular">{fcfa(dish.price * qty)}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Panier + validation ---------- */
function Cart({ lines, channel, subtotal, fee, isTable, tableName, disabled, setCart, capacityLeft, onClose, onSubmit }: {
  lines: (CartLine & { dish: Dish })[]; channel: OrderChannel; subtotal: number; fee: number; isTable: boolean; tableName?: string; disabled: boolean;
  setCart: React.Dispatch<React.SetStateAction<CartLine[]>>; capacityLeft: (d: Dish) => number; onClose?: () => void;
  onSubmit: (info: { customerName?: string; customerPhone?: string; deliveryAddress?: string; note?: string; paymentMethod?: PaymentMethod }) => Promise<void>;
}) {
  const restaurant = useServio((s) => s.restaurant);
  const [step, setStep] = useState<"cart" | "info">("cart");
  const [info, setInfo] = useState({ name: "", phone: "", address: "", note: "" });
  const [payment, setPayment] = useState<PaymentMethod>("especes");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem("servio-customer") || "{}"); setInfo((i) => ({ ...i, ...saved, note: "" })); } catch {}
  }, []);

  const belowMin = channel === "livraison" && subtotal < restaurant.minDeliveryOrder;
  const phoneOk = /^[0-9 +]{9,}$/.test(info.phone.trim());
  const valid = isTable || (info.name.trim() && phoneOk && (channel !== "livraison" || info.address.trim()));

  const update = (idx: number, delta: number) =>
    setCart((c) => c.flatMap((l, i) => {
      if (i !== idx) return [l];
      const dish = lines.find((x) => x.dishId === l.dishId)?.dish;
      if (delta > 0 && dish && capacityLeft(dish) <= 0) return [l];
      const q = l.quantity + delta;
      return q <= 0 ? [] : [{ ...l, quantity: q }];
    }));

  const submit = async () => {
    setSending(true);
    if (!isTable) saveCustomer({ name: info.name, phone: info.phone, address: info.address });
    try {
      await onSubmit({
        customerName: info.name.trim() || undefined,
        customerPhone: info.phone.trim() || undefined,
        deliveryAddress: channel === "livraison" ? info.address.trim() : undefined,
        note: info.note.trim() || undefined,
        paymentMethod: payment,
      });
    } catch (e) {
      setSending(false);
      toast.error(e instanceof ApiError ? errorMessage(e) : "La commande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.");
    }
  };

  const header = (
    <div className="flex items-center justify-between px-5 pb-2 pt-4">
      <h2 className="text-lg font-semibold tracking-tight">{step === "cart" ? "Votre commande" : isTable ? "Confirmer" : channel === "livraison" ? "Livraison" : "Retrait"}</h2>
      {onClose && <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-line-2" aria-label="Fermer"><X size={18} /></button>}
    </div>
  );

  if (lines.length === 0) {
    return (
      <div>
        {header}
        <div className="flex flex-col items-center px-6 pb-10 pt-6 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-line-2 text-muted"><ShoppingBag size={22} /></div>
          <p className="mt-3 font-medium">Votre panier est vide</p>
          <p className="mt-1 text-sm text-muted">Ajoutez des plats pour commencer.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {header}
      {step === "cart" ? (
        <ul className="max-h-[42vh] divide-y divide-line overflow-y-auto px-5 lg:max-h-[50vh]">
          {lines.map((l, idx) => (
            <li key={idx} className="flex items-center gap-3 py-3">
              <DishImage name={l.dish.name} image={l.dish.image} className="h-12 w-12" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{l.dish.name}</p>
                {l.note && <p className="truncate text-xs text-muted">{l.note}</p>}
                <p className="text-sm font-semibold tabular">{fcfa(l.dish.price * l.quantity)}</p>
              </div>
              <div className="flex items-center rounded-xl border border-line">
                <button onClick={() => update(idx, -1)} className="grid h-8 w-8 place-items-center text-ink-2" aria-label="Moins">{l.quantity === 1 ? <Trash2 size={14} /> : <Minus size={14} />}</button>
                <span className="w-6 text-center text-sm font-semibold tabular">{l.quantity}</span>
                <button onClick={() => update(idx, 1)} className="grid h-8 w-8 place-items-center text-ink-2 disabled:opacity-30" disabled={capacityLeft(l.dish) <= 0} aria-label="Plus"><Plus size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-3.5 px-5 pb-1 pt-1">
          {isTable ? (
            <div className="rounded-2xl bg-brand-50 px-4 py-3 text-sm">Commande pour la <b>{tableName}</b>. Elle part directement en cuisine.</div>
          ) : (
            <>
              <Field label="Votre nom"><Input value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} placeholder="Prénom" autoComplete="given-name" /></Field>
              <Field label="Téléphone" hint="Le restaurant peut vous appeler pour confirmer.">
                <div className="relative"><Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <Input value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} placeholder="77 123 45 67" inputMode="tel" className="pl-10" autoComplete="tel" />
                </div>
              </Field>
              {channel === "livraison" && (
                <Field label="Adresse de livraison"><Textarea value={info.address} onChange={(e) => setInfo({ ...info, address: e.target.value })} placeholder="Quartier, rue, repère…" className="min-h-16" /></Field>
              )}
            </>
          )}
          <Field label="Note pour le restaurant (facultatif)"><Input value={info.note} onChange={(e) => setInfo({ ...info, note: e.target.value })} placeholder={isTable ? "Ex. on attend encore une personne" : "Ex. appeler en arrivant"} /></Field>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink-2">Paiement {isTable ? "en fin de repas" : channel === "livraison" ? "à la livraison" : "au retrait"}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(["especes", "wave", "orange_money"] as const).map((m) => (
                <button key={m} onClick={() => setPayment(m)} className={cn("h-10 rounded-xl border text-[13px] font-medium transition", payment === m ? "border-ink bg-ink text-white" : "border-line hover:border-ink/30")}>
                  {m === "especes" ? "Espèces" : m === "wave" ? "Wave" : "Orange Money"}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-2 border-t border-line px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-muted"><span>Sous-total</span><span className="tabular">{fcfa(subtotal)}</span></div>
          {fee > 0 && <div className="flex justify-between text-muted"><span>Livraison</span><span className="tabular">{fcfa(fee)}</span></div>}
          <div className="flex justify-between pt-1 text-base font-semibold"><span>Total</span><span className="tabular">{fcfa(subtotal + fee)}</span></div>
        </div>
        {belowMin && <p className="mt-3 rounded-xl bg-warn-50 px-3 py-2 text-xs text-warn">Minimum {fcfa(restaurant.minDeliveryOrder)} pour la livraison.</p>}
        <div className="mt-4 flex gap-2">
          {step === "info" && <Button variant="secondary" size="lg" className="rounded-2xl" onClick={() => setStep("cart")}>Retour</Button>}
          {step === "cart" ? (
            <Button size="lg" className="flex-1 rounded-2xl" disabled={disabled || belowMin} onClick={() => setStep("info")}>Continuer</Button>
          ) : (
            <Button size="lg" className="flex-1 rounded-2xl" disabled={!valid || sending || disabled || belowMin} onClick={submit}>
              {sending ? "Envoi…" : isTable ? "Envoyer en cuisine" : "Passer la commande"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div className="min-h-dvh animate-pulse bg-surface">
      <div className="h-36 bg-line" />
      <div className="mx-auto -mt-10 max-w-3xl px-4"><div className="h-40 rounded-3xl bg-line-2" /></div>
      <div className="mx-auto mt-6 max-w-3xl space-y-3 px-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-line-2" />)}</div>
    </div>
  );
}

export function useOrderLookup(id: string) {
  const orders = useServio((s) => s.orders);
  return useMemo(() => orders.find((o) => o.id === id), [orders, id]);
}
