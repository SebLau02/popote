import { generatePin } from '../domain/pin.ts';
import type { Api } from './api.ts';
import type { Store } from './store.ts';

export type SyncResult = 'clean' | 'unconfigured' | 'sent';

/** Aucune requête réseau tant que rien n'a changé. */
export async function syncIfDirty(
  store: Store,
  api: Api | null,
  deviceId: string,
  now: () => number = Date.now,
): Promise<SyncResult> {
  if (!(await store.getSyncState()).isDirty) return 'clean';
  if (!api) return 'unconfigured';
  const { backup, revision } = await store.exportBackup(deviceId);
  await api.pushBackup(backup);
  await store.markBackedUp(revision, now());
  return 'sent';
}

/** Télécharge les recettes du code (si le serveur existe) puis les rattache à l'appareil. */
export async function recoverWithPin(
  store: Store,
  api: Api | null,
  deviceId: string,
  pinHash: string,
) {
  if (api) await store.importCatalog(await api.fetchRecipes(pinHash), deviceId);
  return store.claimRecipes(pinHash, deviceId);
}

/**
 * Génère le code de l'utilisateur. Le serveur garantit qu'il n'est pas déjà pris ;
 * sans serveur configuré, il n'y a pas de vérification possible.
 */
export async function createPin(deps: {
  api: Api | null;
  randomBytes: (count: number) => Uint8Array;
  hash: (pin: string) => Promise<string>;
}): Promise<{ pin: string; pinHash: string }> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const pin = generatePin(deps.randomBytes);
    const pinHash = await deps.hash(pin);
    if (!deps.api || (await deps.api.reservePin(pinHash))) return { pin, pinHash };
  }
  throw new Error('Impossible de générer un code libre.');
}
