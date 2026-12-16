"use client";

import { useState } from "react";
import { Copy, Download, KeyRound, ShieldCheck, UserCog } from "lucide-react";
import { Badge, Button, Card, CardHeader, Modal, PageHeader, confirm, toast } from "@/components/ui";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { LoadError, useLoad } from "@/components/admin/shared";
import { errorMessage } from "@/lib/api/client";
import { useSession } from "@/lib/auth/session";
import { mfaStatus, newRecoveryCodes } from "@/lib/services/auth";

/** Mon compte super-admin : mot de passe et double authentification. */
export default function AdminAccountPage() {
  const user = useSession((s) => s.user);
  const { data, error, reload } = useLoad(mfaStatus, []);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);

  const regenerate = async () => {
    const yes = await confirm({ title: "Générer de nouveaux codes de secours ?", tone: "primary", confirmLabel: "Générer", text: "Les anciens codes ne fonctionneront plus." });
    if (!yes) return;
    setBusy(true);
    try { setCodes((await newRecoveryCodes()).recoveryCodes); void reload(); }
    catch (e) { toast.error("Impossible de générer les codes", { text: errorMessage(e) }); }
    finally { setBusy(false); }
  };
  const text = codes ? `Codes de secours SERVIO — ${user?.email}\nChaque code ne sert qu'une fois.\n\n${codes.join("\n")}\n` : "";

  return (
    <>
      <PageHeader title="Mon compte" subtitle={`${user?.name} · ${user?.email}`} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Mot de passe" subtitle="Vos autres appareils seront déconnectés." icon={<KeyRound size={18} />} />
          <div className="p-5"><ChangePasswordForm onDone={() => toast.success("Mot de passe modifié")} /></div>
        </Card>

        <Card>
          <CardHeader title="Double authentification" icon={<ShieldCheck size={18} />} />
          <div className="space-y-4 p-5 text-sm">
            {error ? <LoadError error={error} onRetry={reload} /> : (
              <>
                <div className="flex items-center gap-3 rounded-xl bg-ok-50 px-4 py-3">
                  <ShieldCheck size={20} className="text-ok" />
                  <div className="flex-1"><p className="font-semibold text-ink">Active</p><p className="text-xs text-muted">Un code de votre application est demandé à chaque connexion et pour les actions sensibles.</p></div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">Codes de secours</p>
                    <p className="text-xs text-muted">Pour vous connecter si vous perdez votre téléphone.</p>
                  </div>
                  {data && <Badge tone={data.recoveryCodesLeft <= 2 ? "warn" : "neutral"}>{data.recoveryCodesLeft} restant(s)</Badge>}
                </div>
                <Button variant="secondary" onClick={() => void regenerate()} loading={busy}><KeyRound size={15} /> Générer de nouveaux codes</Button>
                <p className="flex items-start gap-2 rounded-xl bg-canvas px-3 py-2.5 text-xs text-muted">
                  <UserCog size={14} className="mt-0.5 shrink-0" />
                  Nouveau téléphone ? Demandez à un autre super-admin de réinitialiser votre double authentification (page Comptes), ou lancez « npm run admin:create -- --reset-2fa » sur le serveur.
                </p>
              </>
            )}
          </div>
        </Card>
      </div>

      <Modal open={!!codes} onClose={() => setCodes(null)} icon={<KeyRound size={20} />} title="Vos nouveaux codes de secours"
        description="Ils ne seront plus affichés. Gardez-les hors de votre téléphone."
        footer={<Button onClick={() => setCodes(null)}>C&apos;est noté</Button>}>
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-canvas p-4 font-mono text-sm font-semibold">
          {codes?.map((c) => <span key={c} className="rounded-lg bg-white px-2 py-1.5 text-center">{c}</span>)}
        </div>
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => {
            const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
            Object.assign(document.createElement("a"), { href: url, download: "servio-codes-de-secours.txt" }).click();
            URL.revokeObjectURL(url);
          }}><Download size={15} /> Télécharger</Button>
          <Button variant="secondary" className="flex-1" onClick={() => { void navigator.clipboard?.writeText(text); toast.success("Copié"); }}><Copy size={15} /> Copier</Button>
        </div>
      </Modal>
    </>
  );
}
