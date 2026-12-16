"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Bike, Check, ChefHat, Clock, MapPin, ShoppingBag, UtensilsCrossed, XCircle } from "lucide-react";
import { useHydrated } from "@/lib/hooks";
import { useOrderLookup } from "@/components/client-menu";
import { useServio } from "@/lib/store/restaurant";
import { useOrderChannel } from "@/lib/realtime";
import { fetchPublicOrder } from "@/lib/services/public";
import type { OrderStatus } from "@/lib/types";
import { channelLabel, clock, cn, fcfa, paymentLabel } from "@/lib/utils";

const steps: { status: OrderStatus; icon: typeof Check }[] = [
  { status: "nouvelle", icon: Clock },
  { status: "preparation", icon: ChefHat },
  { status: "prete", icon: Check },
];

export default function OrderTrackingPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const hydrated = useHydrated();
  const order = useOrderLookup(id);
  const restaurant = useServio((s) => s.restaurant);
  const [state, setState] = useState<"chargement" | "ok" | "introuvable" | "erreur">("chargement");

  // Mises à jour en direct (Socket.IO). Secours : statut relu toutes les 10 s si le direct est coupé,
  // toutes les 60 s sinon, tant que la commande n'est pas terminée.
  const done = order?.status === "terminee" || order?.status === "annulee";
  const live = useOrderChannel(done ? undefined : id);
  useEffect(() => {
    let alive = true;
    const tick = () => fetchPublicOrder(id)
      .then((o) => { if (alive) setState(o ? "ok" : "introuvable"); })
      .catch(() => { if (alive) setState((st) => (st === "ok" ? st : "erreur")); });
    void tick();
    if (done) return () => { alive = false; };
    const timer = setInterval(tick, live ? 60_000 : 10_000);
    return () => { alive = false; clearInterval(timer); };
  }, [id, done, live]);

  if (!hydrated || (!order && state === "chargement")) return <div className="min-h-dvh animate-pulse bg-surface" />;
  if (!order && state === "erreur") {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div><p className="text-lg font-semibold">Connexion impossible</p><p className="mt-1 text-sm text-muted">Vérifiez votre connexion internet. La page se met à jour toute seule.</p></div>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div><p className="text-lg font-semibold">Commande introuvable</p><Link href={`/r/${slug}`} className="mt-3 inline-block text-sm font-medium text-brand">Retour au menu</Link></div>
      </div>
    );
  }

  const backHref = order.tableId ? `/r/${slug}/t/${order.tableId}` : `/r/${slug}`;
  const idx = order.status === "terminee" ? 3 : steps.findIndex((s) => s.status === order.status);
  const cancelled = order.status === "annulee";

  const texts: Record<OrderStatus, { title: string; text: string }> = {
    nouvelle: { title: "Commande envoyée !", text: "Le restaurant a bien reçu votre commande. Elle va être acceptée dans un instant." },
    preparation: { title: "En cuisine 👨🏾‍🍳", text: "Votre commande est en cours de préparation." },
    prete: {
      title: order.channel === "table" ? "Ça arrive à votre table !" : order.channel === "livraison" ? "En route !" : "Prête à récupérer !",
      text: order.channel === "table" ? "Un serveur vous apporte votre commande." : order.channel === "livraison" ? "Le livreur part avec votre commande." : "Présentez votre numéro de commande au comptoir.",
    },
    terminee: { title: "Bon appétit ! 🍽️", text: "Merci pour votre commande. À très bientôt." },
    annulee: { title: "Commande annulée", text: `Le restaurant n'a pas pu accepter la commande. Appelez le ${restaurant.phone} pour plus d'infos.` },
  };
  const ChannelIcon = order.channel === "table" ? UtensilsCrossed : order.channel === "livraison" ? Bike : ShoppingBag;

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto max-w-md px-4 pb-10 pt-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl text-white font-semibold" style={{ background: restaurant.logoColor }}>{restaurant.name[0]}</div>
          <div><p className="font-semibold leading-tight">{restaurant.name}</p><p className="text-xs text-muted">{restaurant.phone}</p></div>
        </div>

        <div className="rounded-3xl bg-surface p-6 text-center shadow-pop animate-in">
          <div className={cn("mx-auto grid h-16 w-16 place-items-center rounded-full", cancelled ? "bg-bad-50 text-bad" : "bg-brand text-white animate-pulse-ring")}>
            {cancelled ? <XCircle size={28} /> : order.status === "terminee" || order.status === "prete" ? <Check size={28} /> : order.status === "preparation" ? <ChefHat size={28} /> : <Clock size={28} />}
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-muted">Commande #{order.number}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{texts[order.status].title}</h1>
          <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted">{texts[order.status].text}</p>

          {!cancelled && (
            <div className="mt-6 flex items-center">
              {steps.map((s, i) => (
                <div key={s.status} className="flex flex-1 items-center last:flex-none">
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors", i <= idx ? "bg-ink text-white" : "bg-line-2 text-muted")}><s.icon size={16} /></span>
                  {i < steps.length - 1 && <span className={cn("mx-1 h-1 flex-1 rounded-full transition-colors", i < idx ? "bg-ink" : "bg-line-2")} />}
                </div>
              ))}
            </div>
          )}
          {!cancelled && (
            <div className="mt-2 flex justify-between text-[11px] text-muted">
              <span>Reçue</span><span>En cuisine</span><span>{order.channel === "livraison" ? "En route" : order.channel === "table" ? "Servie" : "Prête"}</span>
            </div>
          )}
        </div>

        <div className="mt-4 rounded-3xl bg-surface p-5 shadow-soft">
          <div className="flex items-center gap-2 text-sm">
            <ChannelIcon size={16} className="text-brand" />
            <span className="font-medium">{order.tableName ?? channelLabel[order.channel]}</span>
            <span className="ml-auto text-muted tabular">{clock(order.createdAt)}</span>
          </div>
          {order.deliveryAddress && <p className="mt-2 flex items-start gap-2 text-sm text-muted"><MapPin size={14} className="mt-0.5 shrink-0" />{order.deliveryAddress}</p>}
          <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            {order.items.map((i, k) => (
              <li key={k} className="flex justify-between gap-3">
                <span><b className="tabular">{i.quantity}×</b> {i.name}{i.note && <span className="block text-xs text-muted">{i.note}</span>}</span>
                <span className="tabular">{fcfa(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
            {order.deliveryFee > 0 && <div className="flex justify-between text-muted"><span>Livraison</span><span className="tabular">{fcfa(order.deliveryFee)}</span></div>}
            <div className="flex justify-between font-semibold"><span>Total</span><span className="tabular">{fcfa(order.total)}</span></div>
            {order.paymentMethod && <p className="pt-1 text-xs text-muted">Paiement : {paymentLabel[order.paymentMethod]}{order.paid ? " · payé" : ""}</p>}
          </div>
        </div>

        <Link href={backHref} className="mt-5 flex h-12 items-center justify-center rounded-2xl border border-line bg-surface font-medium hover:bg-line-2">
          Commander autre chose
        </Link>
        <p className="mt-6 text-center text-xs text-muted">Cette page se met à jour automatiquement.</p>
      </div>
    </div>
  );
}
