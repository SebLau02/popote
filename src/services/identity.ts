import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const DEVICE_KEY = 'popote.deviceId';
const PIN_HASH_KEY = 'popote.pinHash';
const PIN_KEY = 'popote.pin';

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

export const getPinHash = () => SecureStore.getItemAsync(PIN_HASH_KEY, options);

export const getPin = () => SecureStore.getItemAsync(PIN_KEY, options);

/** Le code reste dans le stockage chiffré du téléphone, pour pouvoir le réafficher. */
export async function storePin(pin: string, hash: string): Promise<void> {
  await SecureStore.setItemAsync(PIN_KEY, pin, options);
  await SecureStore.setItemAsync(PIN_HASH_KEY, hash, options);
}

/** Seul ce hash quitte le téléphone. */
export const hashPin = (pin: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `popote:v1:${pin}`);
