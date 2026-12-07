import type { Backup, Catalog } from './store.ts';

/**
 * Routes du portfolio (`lib/popote.ts`). Toutes exigent `Authorization: Bearer <token>`.
 *
 * PUT  /api/popote/backup            corps : Backup. Remplace les données de `deviceId`.
 *                                    Répond { missingImages } : les photos à envoyer.
 * GET  /api/popote/recipes           toutes les recettes (Catalog), `ownerPinHash` vide.
 * GET  /api/popote/recipes?pinHash=  les recettes de ce code (Catalog).
 * POST /api/popote/pins              corps : { pinHash }. 201 réservé, 409 déjà pris.
 * GET, PUT /api/popote/images/<nom>  une photo.
 */
export type ApiConfig = { baseUrl: string; token: string };

/** Adresse d'une photo, pour le transfert direct de fichier. */
export type Remote = { url: string; headers: Record<string, string> };

export type Api = ReturnType<typeof createApi>;

export function createApi(config: ApiConfig, fetchFn: typeof fetch = fetch) {
  const url = (path: string) => `${config.baseUrl.replace(/\/$/, '')}/api/popote${path}`;
  const authorization = { Authorization: `Bearer ${config.token}` };
  const request = (path: string, init: RequestInit = {}) =>
    fetchFn(url(path), {
      ...init,
      headers: { ...authorization, 'Content-Type': 'application/json' },
    });

  const ensureOk = (response: Response) => {
    if (!response.ok) throw new Error(`Le serveur a répondu ${response.status}.`);
    return response;
  };

  return {
    /** Renvoie les chemins des photos que le serveur n'a pas encore. */
    async pushBackup(backup: Backup): Promise<string[]> {
      const response = ensureOk(
        await request('/backup', { method: 'PUT', body: JSON.stringify(backup) }),
      );
      return ((await response.json()) as { missingImages: string[] }).missingImages;
    },
    image(path: string): Remote {
      const name = path.slice(path.lastIndexOf('/') + 1);
      return { url: url(`/images/${encodeURIComponent(name)}`), headers: authorization };
    },
    async fetchRecipes(pinHash?: string): Promise<Catalog> {
      const query = pinHash ? `?pinHash=${encodeURIComponent(pinHash)}` : '';
      return (await ensureOk(await request(`/recipes${query}`)).json()) as Catalog;
    },
    /** false si le code est déjà utilisé. */
    async reservePin(pinHash: string): Promise<boolean> {
      const response = await request('/pins', {
        method: 'POST',
        body: JSON.stringify({ pinHash }),
      });
      if (response.status === 409) return false;
      ensureOk(response);
      return true;
    },
  };
}
