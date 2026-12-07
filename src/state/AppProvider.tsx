import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';

import type { Snapshot, Store } from '../data/store.ts';
import { NO_FILTERS, type RecipeFilters } from '../domain/filter.ts';
import { scheduleBackup } from '../services/backup.ts';
import { getStore } from '../services/database.ts';
import { getDeviceId, getPin, getPinHash, storePin } from '../services/identity.ts';

type AppValue = {
  data: Snapshot;
  deviceId: string;
  pinHash: string | null;
  pin: string | null;
  savePin: (pin: string, hash: string) => Promise<void>;
  filters: RecipeFilters;
  setFilters: (filters: RecipeFilters) => void;
  /** Exécute une action sur la base puis rafraîchit l'affichage. */
  run: <T>(action: (store: Store) => Promise<T>) => Promise<T | undefined>;
  refresh: () => Promise<void>;
};

const AppContext = createContext<AppValue | null>(null);

export function useApp(): AppValue {
  const value = use(AppContext);
  if (!value) throw new Error('useApp doit être utilisé sous <AppProvider>.');
  return value;
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

type Session = { store: Store; deviceId: string };

export function AppProvider({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  const [session, setSession] = useState<Session | null>(null);
  const [data, setData] = useState<Snapshot | null>(null);
  const [pinHash, setPinHash] = useState<string | null>(null);
  const [pin, setPin] = useState<string | null>(null);
  const [filters, setFilters] = useState<RecipeFilters>(NO_FILTERS);

  useEffect(() => {
    (async () => {
      const store = await getStore();
      const deviceId = await getDeviceId();
      setPinHash(await getPinHash());
      setPin(await getPin());
      setData(await store.load());
      setSession({ store, deviceId });
      onReady();
      await scheduleBackup();
    })().catch((error: unknown) => {
      onReady();
      Alert.alert('Démarrage impossible', errorMessage(error));
    });
  }, [onReady]);

  const refresh = useCallback(async () => {
    if (session) setData(await session.store.load());
  }, [session]);

  // La tâche de fond a pu modifier l'état de sauvegarde pendant l'absence.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const run = useCallback(
    async <T,>(action: (store: Store) => Promise<T>): Promise<T | undefined> => {
      if (!session) return undefined;
      try {
        return await action(session.store);
      } catch (error) {
        Alert.alert('Action impossible', errorMessage(error));
        return undefined;
      } finally {
        await refresh();
      }
    },
    [session, refresh],
  );

  const savePin = useCallback(async (code: string, hash: string) => {
    await storePin(code, hash);
    setPin(code);
    setPinHash(hash);
  }, []);

  const value = useMemo<AppValue | null>(
    () =>
      session && data
        ? {
            data,
            deviceId: session.deviceId,
            pinHash,
            pin,
            savePin,
            filters,
            setFilters,
            run,
            refresh,
          }
        : null,
    [session, data, pinHash, pin, savePin, filters, run, refresh],
  );

  return value ? <AppContext value={value}>{children}</AppContext> : null;
}
