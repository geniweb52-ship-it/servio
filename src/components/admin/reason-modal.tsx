"use client";

import { useState } from "react";
import { Button, Field, Modal, Textarea } from "@/components/ui";

/** Confirmation d'une action sensible avec un motif (enregistré dans le journal d'activité). */
export function ReasonModal({ open, onClose, title, text, confirmLabel, onConfirm, required }: {
  open: boolean; onClose: () => void; title: string; text: string; confirmLabel: string; onConfirm: (reason?: string) => Promise<void>; required?: boolean;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => { setReason(""); onClose(); };
  return (
    <Modal open={open} onClose={close} title={title} description={text}
      footer={<><Button variant="secondary" onClick={close}>Retour</Button>
        <Button variant="danger" loading={busy} disabled={required && reason.trim().length < 3}
          onClick={async () => { setBusy(true); await onConfirm(reason.trim() || undefined); setBusy(false); close(); }}>{confirmLabel}</Button></>}>
      <Field label={required ? "Motif" : "Motif (facultatif)"} hint="Visible dans le journal d'activité.">
        <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
      </Field>
    </Modal>
  );
}
