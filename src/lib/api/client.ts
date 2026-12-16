import { API_URL } from "@/lib/config";

/** Erreur normalisée renvoyée par l'API (format NestJS : { statusCode, message, error }). */
export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
    this.name = "ApiError";
  }
}

/** Émis quand l'API répond 402 (essai terminé, renouvellement dû ou compte suspendu). */
export const SUBSCRIPTION_INACTIVE_EVENT = "servio:subscription-inactive";

/** Émis quand l'API refuse le jeton (401 : expiré, compte désactivé, déconnexion forcée par All-In-Tech). */
export const SESSION_EXPIRED_EVENT = "servio:session-expired";

let accessToken: string | null = null;
export function setAccessToken(token: string | null) {
  accessToken = token;
}

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query) {
  const url = new URL(path, API_URL);
  if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  return url.toString();
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  let res: Response;
  const sentToken = !!accessToken;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Impossible de joindre le serveur. Vérifiez votre connexion.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Abonnement échu pendant l'utilisation : l'espace affiche l'écran de fin d'essai (voir RoleGuard).
    if (res.status === 402 && typeof window !== "undefined") window.dispatchEvent(new Event(SUBSCRIPTION_INACTIVE_EVENT));
    // Jeton refusé alors qu'on en envoyait un : la session est terminée (voir RoleGuard).
    if (res.status === 401 && sentToken && typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    // Erreurs de validation : « password: 8 caractères minimum. » → « 8 caractères minimum. »
    const msg = Array.isArray(data?.message)
      ? data.message.map((m: string) => String(m).replace(/^[\w.]+: /, "")).join(" ")
      : data?.message;
    throw new ApiError(res.status, msg || defaultMessage(res.status), data);
  }
  return data as T;
}

function defaultMessage(status: number) {
  if (status === 401) return "Votre session a expiré. Reconnectez-vous.";
  if (status === 403) return "Vous n'avez pas l'autorisation d'effectuer cette action.";
  if (status === 404) return "Élément introuvable.";
  if (status >= 500) return "Erreur du serveur. Réessayez dans un instant.";
  return "La requête a échoué.";
}

/** Téléchargement d'un fichier protégé (export CSV) : renvoie son contenu. */
async function download(path: string, query?: Query): Promise<Blob> {
  const res = await fetch(buildUrl(path, query), { headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {} }).catch(() => {
    throw new ApiError(0, "Impossible de joindre le serveur. Vérifiez votre connexion.");
  });
  if (!res.ok) throw new ApiError(res.status, defaultMessage(res.status));
  return res.blob();
}

export const http = {
  download,
  get: <T>(path: string, query?: Query) => request<T>("GET", path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
};

export function errorMessage(e: unknown) {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return "Une erreur inattendue est survenue.";
}
