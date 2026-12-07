import type { Backup, Catalog } from './store.ts';

/**
 * Contrat attendu des routes du portfolio (pas encore écrites).
 * Toutes exigent `Authorization: Bearer <token>`.
 *
 * PUT  /api/popote/backup            corps : Backup. Remplace les données de `deviceId`.
 * GET  /api/popote/recipes           toutes les recettes (Catalog), `ownerPinHash` vide.
 * GET  /api/popote/recipes?pinHash=  les recettes de ce code (Catalog).
 * POST /api/popote/pins              corps : { pinHash }. 201 réservé, 409 déjà pris.
 */
export type ApiConfig = { baseUrl: string; token: string };

export type Api = ReturnType<typeof createApi>;

export function createApi(config: ApiConfig, fetchFn: typeof fetch = fetch) {
  const request = (path: string, init: RequestInit = {}) =>
    fetchFn(`${config.baseUrl.replace(/\/$/, '')}/api/popote${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
    });

  const ensureOk = (response: Response) => {
    if (!response.ok) throw new Error(`Le serveur a répondu ${response.status}.`);
    return response;
  };

  return {
    async pushBackup(backup: Backup): Promise<void> {
      ensureOk(await request('/backup', { method: 'PUT', body: JSON.stringify(backup) }));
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
