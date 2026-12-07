import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import type { Photos } from '../data/usecases.ts';

const FOLDER = 'recipes';

function ensureFolder(): Directory {
  const directory = new Directory(Paths.document, FOLDER);
  if (!directory.exists) directory.create();
  return directory;
}

/** Copie la photo choisie dans l'app et renvoie son chemin relatif. */
export async function pickRecipeImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
  });
  if (result.canceled) return null;
  const directory = ensureFolder();
  const source = new File(result.assets[0]!.uri);
  const name = `${Crypto.randomUUID()}${source.extension || '.jpg'}`;
  await source.copy(new File(directory, name));
  return `${FOLDER}/${name}`;
}

// Chemin relatif en base : le dossier de l'app change d'une mise à jour iOS à l'autre.
export const imageUri = (path: string) => new File(Paths.document, path).uri;

export function deleteRecipeImage(path: string): void {
  const file = new File(Paths.document, path);
  if (file.exists) file.delete();
}

/** Envoi et réception des photos pour la synchronisation. */
export const photos: Photos = {
  exists: (path) => new File(Paths.document, path).exists,
  async upload(path, { url, headers }) {
    const file = new File(Paths.document, path);
    const { status } = await file.upload(url, {
      httpMethod: 'PUT',
      headers: { ...headers, 'Content-Type': file.type || 'image/jpeg' },
    });
    if (status >= 300) throw new Error(`Le serveur a répondu ${status}.`);
  },
  async download(path, { url, headers }) {
    ensureFolder();
    // Android peut laisser un fichier partiel : on ne le renomme qu'une fois complet.
    const partial = new File(Paths.document, `${path}.part`);
    try {
      await File.downloadFileAsync(url, partial, { headers, idempotent: true });
      await partial.move(new File(Paths.document, path));
    } catch (error) {
      if (partial.exists) partial.delete();
      throw error;
    }
  },
  remove: deleteRecipeImage,
};
