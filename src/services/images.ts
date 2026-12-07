import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const FOLDER = 'recipes';

/** Copie la photo choisie dans l'app et renvoie son chemin relatif. */
export async function pickRecipeImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
  });
  if (result.canceled) return null;
  const directory = new Directory(Paths.document, FOLDER);
  if (!directory.exists) directory.create();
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
