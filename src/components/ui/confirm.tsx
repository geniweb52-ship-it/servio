"use client";

import { useState, type ReactNode } from "react";
import { create } from "zustand";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./overlay";
import { Button } from "./button";

interface ConfirmOptions {
  title: string;
  text?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
}

interface ConfirmState {
  current: (ConfirmOptions & { resolve: (v: boolean) => void }) | null;
}

const useConfirm = create<ConfirmState>(() => ({ current: null }));

/** const ok = await confirm({ title: "Supprimer ce plat ?", tone: "danger" }) */
export function confirm(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => useConfirm.setState({ current: { tone: "danger", ...opts, resolve } }));
}

export function ConfirmHost() {
  const current = useConfirm((s) => s.current);
  const [busy, setBusy] = useState(false);
  const close = (v: boolean) => {
    current?.resolve(v);
    useConfirm.setState({ current: null });
    setBusy(false);
  };
  return (
    <Modal
      open={!!current}
      onClose={() => close(false)}
      size="sm"
      icon={current?.tone === "danger" ? <AlertTriangle size={20} className="text-bad" /> : undefined}
      title={current?.title ?? ""}
      description={current?.text}
      footer={<>
        <Button variant="secondary" onClick={() => close(false)}>{current?.cancelLabel ?? "Annuler"}</Button>
        <Button variant={current?.tone === "danger" ? "danger" : "primary"} loading={busy} onClick={() => { setBusy(true); close(true); }} autoFocus>
          {current?.confirmLabel ?? "Confirmer"}
        </Button>
      </>}
    />
  );
}
