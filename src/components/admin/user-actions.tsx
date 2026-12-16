"use client";

import { useState } from "react";
import { Copy, KeyRound, LockOpen, LogOut, ShieldOff, UserCheck, UserX } from "lucide-react";
import { ActionMenu, Button, Modal, confirm, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { useSession } from "@/lib/auth/session";
import { resetUserMfa, resetUserPassword, revokeUserSessions, unlockUser, updateUser } from "@/lib/services/admin";
import type { Role } from "@/lib/types";

export interface ActionableUser { id: string; name: string; email: string; phone?: string; role: Role; active: boolean; locked?: boolean }

/**
 * Actions du super-admin sur un compte : mot de passe temporaire, déconnexion partout,
 * déverrouillage, désactivation, réinitialisation de la double authentification.
 */
export function UserActions({ user, onChanged }: { user: ActionableUser; onChanged: () => void }) {
  const me = useSession((s) => s.user?.id);
  const [temp, setTemp] = useState<string | null>(null);
  const self = me === user.id;

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); onChanged(); } catch (e) { toast.error("Action impossible", { text: errorMessage(e) }); }
  };

  const resetPassword = async () => {
    const yes = await confirm({
      title: `Nouveau mot de passe pour ${user.name} ?`, tone: "primary", confirmLabel: "Créer un mot de passe temporaire",
      text: "Son mot de passe actuel ne marchera plus et ses appareils seront déconnectés. Vous lui communiquerez le mot de passe temporaire (par téléphone ou WhatsApp) ; il devra le changer à la connexion.",
    });
    if (!yes) return;
    try { const r = await resetUserPassword(user.id); setTemp(r.temporaryPassword); onChanged(); } catch (e) { toast.error("Action impossible", { text: errorMessage(e) }); }
  };

  const toggleActive = async () => {
    if (user.active) {
      const yes = await confirm({ title: `Désactiver ${user.name} ?`, confirmLabel: "Désactiver", text: "Ce compte ne pourra plus se connecter, et il est déconnecté immédiatement. Rien n'est supprimé : vous pourrez le réactiver." });
      if (!yes) return;
    }
    await act(() => updateUser(user.id, { active: !user.active }), user.active ? "Compte désactivé" : "Compte réactivé");
  };

  const items = [
    !self && { label: "Mot de passe temporaire", icon: <KeyRound size={15} />, onClick: () => void resetPassword() },
    !self && { label: "Déconnecter de tous ses appareils", icon: <LogOut size={15} />, onClick: () => void act(() => revokeUserSessions(user.id), "Compte déconnecté partout") },
    user.locked && { label: "Déverrouiller la connexion", icon: <LockOpen size={15} />, onClick: () => void act(() => unlockUser(user.id), "Connexion déverrouillée") },
    user.role === "super_admin" && !self && {
      label: "Réinitialiser la double authentification", icon: <ShieldOff size={15} />,
      onClick: async () => {
        if (await confirm({ title: "Réinitialiser la double authentification ?", text: `${user.name} devra la reconfigurer à sa prochaine connexion (téléphone perdu ou changé).`, confirmLabel: "Réinitialiser" })) {
          await act(() => resetUserMfa(user.id), "Double authentification réinitialisée");
        }
      },
    },
    !self && "sep" as const,
    !self && { label: user.active ? "Désactiver le compte" : "Réactiver le compte", icon: user.active ? <UserX size={15} /> : <UserCheck size={15} />, danger: user.active, onClick: () => void toggleActive() },
  ].filter(Boolean) as Parameters<typeof ActionMenu>[0]["items"];

  if (!items.length) return null;
  return (
    <>
      <ActionMenu items={items} label={`Actions pour ${user.name}`} />
      <Modal
        open={!!temp} onClose={() => setTemp(null)} icon={<KeyRound size={20} />}
        title="Mot de passe temporaire"
        description={`Communiquez-le à ${user.name} (${user.phone || user.email}). Il ne sera plus jamais affiché.`}
        footer={<Button onClick={() => setTemp(null)}>C&apos;est noté</Button>}
      >
        <div className="flex items-center gap-2 rounded-xl bg-canvas p-4">
          <code className="flex-1 text-center font-mono text-xl font-bold tracking-wider text-ink">{temp}</code>
          <Button variant="secondary" size="sm" onClick={() => { void navigator.clipboard?.writeText(temp ?? ""); toast.success("Copié"); }}><Copy size={15} /> Copier</Button>
        </div>
        <p className="mt-3 text-xs text-muted">Identifiant de connexion : <strong className="text-ink-2">{user.email}</strong></p>
      </Modal>
    </>
  );
}
