import { generatePin } from '../domain/pin.ts';
import type { Api, Remote } from './api.ts';
import type { Store } from './store.ts';

/** Fichiers photo de l'appareil, désignés par leur chemin relatif. */
export type Photos = {
  exists: (path: string) => boolean;
  upload: (path: string, to: Remote) => Promise<void>;
  download: (path: string, from: Remote) => Promise<void>;
  remove: (path: string) => void;
};

export type SyncResult = 'clean' | 'unconfigured' | 'sent';

/** Aucune requête réseau tant que rien n'a changé. */
export async function syncIfDirty(
  store: Store,
  api: Api | null,
  deviceId: string,
  photos: Photos,
  now: () => number = Date.now,
): Promise<SyncResult> {
  if (!(await store.getSyncState()).isDirty) return 'clean';
  if (!api) return 'unconfigured';
  const { backup, revision } = await store.exportBackup(deviceId);
  for (const path of await api.pushBackup(backup)) {
    if (photos.exists(path)) await photos.upload(path, api.image(path));
  }
  await store.markBackedUp(revision, now());
  return 'sent';
}

/** Récupère les recettes de tout le monde, avec leurs photos. */
async function pullRecipes(store: Store, api: Api, deviceId: string, photos: Photos) {
  const catalog = await api.fetchRecipes();
  for (const { imagePath } of catalog.recipes) {
    if (!imagePath || photos.exists(imagePath)) continue;
    // Une photo en échec ne bloque pas les recettes : elle sera retentée la fois suivante.
    await photos.download(imagePath, api.image(imagePath)).catch(() => undefined);
  }
  const obsolete = await store.importCatalog(catalog, deviceId, { complete: true });
  obsolete.forEach(photos.remove);
}

/** Envoie les changements de ce téléphone, puis récupère ceux des autres. */
export async function syncAll(
  store: Store,
  api: Api | null,
  deviceId: string,
  photos: Photos,
): Promise<SyncResult> {
  const sent = await syncIfDirty(store, api, deviceId, photos);
  if (!api) return sent;
  await pullRecipes(store, api, deviceId, photos);
  // Une recette reçue par transfert doit être renvoyée sous ce téléphone.
  const resent = await syncIfDirty(store, api, deviceId, photos);
  return resent === 'sent' ? 'sent' : sent;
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
