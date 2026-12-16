"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AlertCircle, Check, Copy, Download, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import type { SessionUser } from "@/lib/auth/session";
import { mfaConfirm, mfaSetup, mfaVerify } from "@/lib/services/auth";
import { cn } from "@/lib/utils";

type Phase = "scan" | "codes" | "verify";

/**
 * Double authentification du super-admin, après le mot de passe :
 * - première fois : scanner le QR code → saisir un code → noter les codes de secours → se connecter ;
 * - ensuite : saisir le code à 6 chiffres (ou un code de secours).
 */
export function MfaStep({ step, challenge, email, onDone, onCancel }: {
  step: "setup" | "verify"; challenge: string; email: string; onDone: (u: SessionUser) => void; onCancel: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(step === "setup" ? "scan" : "verify");
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (step !== "setup") return;
    let alive = true;
    mfaSetup(challenge)
      .then(async ({ secret, uri }) => {
        const qr = await QRCode.toDataURL(uri, { margin: 1, width: 220, color: { dark: "#10264F", light: "#FFFFFF" } });
        if (alive) setSetup({ secret, qr });
      })
      .catch((e) => alive && setError(errorMessage(e)));
    return () => { alive = false; };
  }, [step, challenge]);

  const run = async (fn: () => Promise<void>) => {
    setError(null); setBusy(true);
    try { await fn(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  const confirm = () => run(async () => {
    const res = await mfaConfirm(challenge, code.trim());
    setCodes(res.recoveryCodes); setCode(""); setPhase("codes");
  });
  const verify = () => run(async () => {
    const user = await mfaVerify(challenge, useRecovery ? { recoveryCode: code.trim() } : { code: code.trim() });
    onDone(user);
  });

  const codesText = `Codes de secours SERVIO — ${email}\nChaque code ne sert qu'une fois.\n\n${codes.join("\n")}\n`;
  const download = () => {
    const url = URL.createObjectURL(new Blob([codesText], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "servio-codes-de-secours.txt" });
    a.click(); URL.revokeObjectURL(url); setSaved(true);
  };

  const codeInput = (autoFocus = true) => (
    <Field label={useRecovery ? "Code de secours" : "Code à 6 chiffres"}>
      <Input
        value={code} autoFocus={autoFocus} autoComplete="one-time-code"
        inputMode={useRecovery ? "text" : "numeric"} maxLength={useRecovery ? 40 : 6}
        placeholder={useRecovery ? "xxxx-xxxx-xxxx" : "123 456"}
        onChange={(e) => setCode(useRecovery ? e.target.value : e.target.value.replace(/\D/g, ""))}
        className="text-center font-mono text-lg tracking-[0.35em]"
      />
    </Field>
  );

  return (
    <div className="animate-in">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy text-white shadow-soft"><ShieldCheck size={22} /></span>
      <h1 className="mt-5 font-display text-3xl font-extrabold">
        {phase === "scan" ? "Sécurisez votre accès" : phase === "codes" ? "Vos codes de secours" : "Vérification en deux étapes"}
      </h1>
      <p className="mt-2 text-[15px] text-muted">
        {phase === "scan" && "L'espace All-In-Tech contrôle tous les restaurants : un mot de passe ne suffit pas. Configurez une application d'authentification (une seule fois)."}
        {phase === "codes" && "Si vous perdez votre téléphone, ces codes vous permettront de vous connecter. Chacun ne sert qu'une fois. Gardez-les hors de ce téléphone."}
        {phase === "verify" && (step === "setup" ? "Dernière étape : saisissez le code qui s'affiche maintenant dans l'application (attendez qu'il change si c'est le même que tout à l'heure)." : "Ouvrez votre application d'authentification et saisissez le code SERVIO.")}
      </p>

      {error && (
        <p role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-bad/20 bg-bad-50 px-4 py-3 text-sm text-bad">
          <AlertCircle size={17} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}

      {phase === "scan" && (
        <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); void confirm(); }}>
          <ol className="space-y-2 text-sm text-ink-2">
            <li className="flex gap-2"><Num n={1} /> Installez <strong>Google Authenticator</strong> ou <strong>Microsoft Authenticator</strong> sur votre téléphone.</li>
            <li className="flex gap-2"><Num n={2} /> Scannez ce QR code avec l&apos;application.</li>
            <li className="flex gap-2"><Num n={3} /> Saisissez le code à 6 chiffres affiché.</li>
          </ol>
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-canvas p-4 sm:flex-row sm:items-center">
            {/* QR code généré localement (data URL) : next/image n'apporte rien ici */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {setup ? <img src={setup.qr} alt="QR code à scanner avec l'application d'authentification" width={160} height={160} className="rounded-xl bg-white p-1" /> : <div className="skeleton h-40 w-40 rounded-xl" />}
            <div className="min-w-0 text-center sm:text-left">
              <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-muted sm:justify-start"><Smartphone size={13} /> Impossible de scanner ?</p>
              <p className="mt-1 text-xs text-muted">Saisissez cette clé dans l&apos;application :</p>
              <p className="mt-1 break-all font-mono text-[13px] font-semibold text-ink">{setup?.secret.replace(/(.{4})/g, "$1 ").trim() ?? "…"}</p>
            </div>
          </div>
          {codeInput(false)}
          <Button type="submit" size="lg" className="w-full" loading={busy} disabled={code.length !== 6 || !setup}>Activer</Button>
        </form>
      )}

      {phase === "codes" && (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-canvas p-4 font-mono text-sm font-semibold">
            {codes.map((c) => <span key={c} className="rounded-lg bg-white px-2 py-1.5 text-center">{c}</span>)}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={download}><Download size={16} /> Télécharger</Button>
            <Button variant="secondary" className="flex-1" onClick={() => { void navigator.clipboard?.writeText(codesText); setSaved(true); }}><Copy size={16} /> Copier</Button>
          </div>
          <label className="flex items-start gap-2.5 text-sm text-ink-2">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand" />
            J&apos;ai mis ces codes en lieu sûr.
          </label>
          <Button size="lg" className="w-full" disabled={!saved} onClick={() => setPhase("verify")}><Check size={17} /> Continuer</Button>
        </div>
      )}

      {phase === "verify" && (
        <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
          {codeInput()}
          <Button type="submit" size="lg" className="w-full" loading={busy} disabled={useRecovery ? code.trim().length < 6 : code.length !== 6}>Se connecter</Button>
          <button type="button" onClick={() => { setUseRecovery((v) => !v); setCode(""); setError(null); }} className="flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            <KeyRound size={14} /> {useRecovery ? "Utiliser le code de l'application" : "J'ai perdu mon téléphone : utiliser un code de secours"}
          </button>
        </form>
      )}

      <button type="button" onClick={onCancel} className={cn("mt-6 text-sm font-medium text-muted hover:text-ink")}>← Revenir à la connexion</button>
    </div>
  );
}

function Num({ n }: { n: number }) {
  return <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-bold text-white">{n}</span>;
}
