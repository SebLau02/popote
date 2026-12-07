import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const DEVICE_KEY = 'popote.deviceId';
const PIN_KEY = 'popote.pinHash';

// Lisible par la sauvegarde en arrière-plan, téléphone verrouillé.
const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

export async function getDeviceId(): Promise<string> {
  const stored = await SecureStore.getItemAsync(DEVICE_KEY, options);
  if (stored) return stored;
  const id = Crypto.randomUUID();
  await SecureStore.setItemAsync(DEVICE_KEY, id, options);
  return id;
}

export const getPinHash = () => SecureStore.getItemAsync(PIN_KEY, options);

export const savePinHash = (hash: string) => SecureStore.setItemAsync(PIN_KEY, hash, options);

/** Seul ce hash est conservé : le code n'est jamais enregistré en clair. */
export const hashPin = (pin: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `popote:v1:${pin}`);
