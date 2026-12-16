"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { useSession } from "@/lib/auth/session";
import { changePassword } from "@/lib/services/auth";

/**
 * Changer son mot de passe. Le super-admin confirme avec le code de son application.
 * Les autres appareils connectés au compte sont déconnectés.
 */
export function ChangePasswordForm({ onDone, submitLabel = "Changer le mot de passe", currentLabel = "Mot de passe actuel" }: {
  onDone?: () => void; submitLabel?: string; currentLabel?: string;
}) {
  const isAdmin = useSession((s) => s.user?.role === "super_admin");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [code, setCode] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = again.length > 0 && next !== again;
  const valid = current && next.length >= 8 && next === again && (!isAdmin || code.length === 6);

  const submit = async () => {
    setError(null); setBusy(true);
    try {
      await changePassword({ currentPassword: current, newPassword: next, ...(isAdmin ? { code } : {}) });
      setCurrent(""); setNext(""); setAgain(""); setCode("");
      onDone?.();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) void submit(); }}>
      {error && (
        <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-bad/20 bg-bad-50 px-4 py-3 text-sm text-bad">
          <AlertCircle size={17} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}
      <Field label={currentLabel}>
        <Input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
      </Field>
      <Field label="Nouveau mot de passe" hint="8 caractères minimum. Évitez votre nom ou celui du restaurant.">
        <div className="relative">
          <Input type={show ? "text" : "password"} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className="pr-11" required minLength={8} />
          <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-line-2" aria-label={show ? "Masquer" : "Afficher"}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </Field>
      <Field label="Confirmer le nouveau mot de passe" error={mismatch ? "Les deux mots de passe sont différents." : undefined}>
        <Input type={show ? "text" : "password"} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
      </Field>
      {isAdmin && (
        <Field label="Code de votre application d'authentification">
          <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="font-mono tracking-[0.3em]" placeholder="123456" />
        </Field>
      )}
      <Button type="submit" className="w-full" size="lg" loading={busy} disabled={!valid}>{submitLabel}</Button>
    </form>
  );
}
