export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

/** Passe par le proxy Next.js (port 3000) — évite localhost:3001 direct */
export const API_PROXY = "/api";

export async function checkApiAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${API_PROXY}/auth/me`, {
      credentials: "include",
      signal: AbortSignal.timeout(6000),
    });
    return res.ok || res.status === 401;
  } catch {
    return false;
  }
}

/**
 * Au-delà, on abandonne plutôt que de laisser une page sur son message de
 * chargement indéfiniment : l'appelant reçoit une erreur qu'il sait afficher.
 * Large, pour laisser passer un réveil à froid de l'API sur Render.
 */
const API_TIMEOUT_MS = 20_000;

/**
 * Lectures identiques en cours, partagées : une page connectée faisait
 * jusqu'à six fois /auth/me et cinq fois /players/me en même temps (en-tête,
 * notifications, carte d'accès…), et ces doublons faisaient la queue devant
 * la base. Seules les lectures (GET sans corps ni signal propre) sont
 * partagées, et seulement le temps de la requête : aucun cache durable.
 */
const inFlight = new Map<string, Promise<unknown>>();

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const method = (options?.method ?? "GET").toUpperCase();
  const shareable =
    method === "GET" && !options?.body && !options?.signal && !options?.headers;

  if (!shareable) return requestJson<T>(path, options);

  let pending = inFlight.get(path);
  if (!pending) {
    pending = requestJson<unknown>(path, options).finally(() =>
      inFlight.delete(path),
    );
    inFlight.set(path, pending);
  }
  // Copie par appelant : aucun composant ne modifie l'objet d'un autre.
  return structuredClone(await pending) as T;
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_PROXY}${path}`, {
      ...options,
      signal: options?.signal ?? AbortSignal.timeout(API_TIMEOUT_MS),
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new Error("Le serveur met trop de temps à répondre. Réessayez dans un instant.");
    }
    throw err;
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(
      (err as { message?: string }).message ?? "Erreur API"
    );
  }
  return res.json();
}
