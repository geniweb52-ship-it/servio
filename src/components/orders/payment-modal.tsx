"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button, Input, Modal } from "@/components/ui";
import type { PaymentMethod } from "@/lib/types";
import { cn, fcfa, paymentLabel } from "@/lib/utils";
import { PaymentGlyph } from "./meta";

const METHODS: PaymentMethod[] = ["especes", "wave", "orange_money", "carte"];

/** Encaissement : choix du moyen de paiement + rendu monnaie pour les espèces. */
export function PaymentModal({ open, onClose, total, title, description, onPay, confirmLabel }: {
  open: boolean; onClose: () => void; total: number; title: string; description?: string;
  onPay: (method: PaymentMethod, cashReceived?: number) => Promise<void> | void; confirmLabel?: string;
}) {
  const [method, setMethod] = useState<PaymentMethod>("especes");
  const [cash, setCash] = useState<number | "">("");
  const [busy, setBusy] = useState(false);

  const received = cash === "" ? total : cash;
  const change = method === "especes" ? received - total : 0;
  const quick = [...new Set([total, Math.ceil(total / 1000) * 1000, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000])].filter((v) => v >= total).slice(0, 4);
  const invalid = method === "especes" && received < total;

  const pay = async () => {
    setBusy(true);
    try { await onPay(method, method === "especes" ? received : undefined); setCash(""); } finally { setBusy(false); }
  };

  return (
    <Modal
      open={open} onClose={onClose} size="md" title={title} description={description}
      footer={<>
        <Button variant="secondary" onClick={onClose} className="max-sm:flex-1">Annuler</Button>
        <Button size="lg" variant="success" onClick={pay} loading={busy} disabled={invalid} className="max-sm:flex-[2]">
          <Check size={18} /> {confirmLabel ?? `Encaisser ${fcfa(total)}`}
        </Button>
      </>}
    >
      <div className="rounded-2xl bg-navy p-5 text-center text-white">
        <p className="text-xs font-medium uppercase tracking-wider text-white/55">Montant à encaisser</p>
        <p className="mt-1 font-display text-4xl font-extrabold tabular">{fcfa(total)}</p>
      </div>

      <p className="mb-2 mt-5 text-[13px] font-semibold text-ink-2">Moyen de paiement</p>
      <div className="grid grid-cols-2 gap-2">
        {METHODS.map((m) => (
          <button
            key={m} onClick={() => setMethod(m)} aria-pressed={method === m}
            className={cn("flex h-16 items-center gap-3 rounded-2xl border-2 px-3 text-left text-sm font-semibold transition active:scale-[0.98]",
              method === m ? "border-brand bg-brand-50/60 text-ink" : "border-line bg-surface text-ink-2 hover:border-navy/20")}
          >
            <PaymentGlyph method={m} />
            {paymentLabel[m]}
          </button>
        ))}
      </div>

      {method === "especes" && (
        <div className="mt-5 animate-in">
          <p className="mb-2 text-[13px] font-semibold text-ink-2">Montant reçu</p>
          <div className="flex flex-wrap gap-2">
            {quick.map((v) => (
              <button key={v} onClick={() => setCash(v)} className={cn("h-10 rounded-xl border px-3 text-sm font-semibold tabular transition",
                received === v ? "border-navy bg-navy text-white" : "border-line hover:border-navy/30")}>
                {v === total ? "Montant exact" : fcfa(v)}
              </button>
            ))}
          </div>
          <Input type="number" inputMode="numeric" min={0} placeholder="Autre montant" value={cash} onChange={(e) => setCash(e.target.value === "" ? "" : Number(e.target.value))} className="mt-2" />
          <div className={cn("mt-3 flex items-center justify-between rounded-xl px-4 py-3 text-sm", invalid ? "bg-bad-50 text-bad" : "bg-ok-50 text-ok")}>
            <span className="font-semibold">{invalid ? "Montant insuffisant" : "Monnaie à rendre"}</span>
            <span className="font-display text-lg font-extrabold tabular">{fcfa(Math.abs(change))}</span>
          </div>
        </div>
      )}
      {(method === "wave" || method === "orange_money") && (
        <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-sm text-muted animate-in">
          Vérifiez la réception du paiement sur le téléphone du restaurant avant de valider.
        </p>
      )}
    </Modal>
  );
}
