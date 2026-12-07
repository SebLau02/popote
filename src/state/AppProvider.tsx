import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';

import type { Snapshot, Store } from '../data/store.ts';
import { NO_FILTERS, type RecipeFilters } from '../domain/filter.ts';
import type { SyncResult } from '../data/usecases.ts';
import { runSync, scheduleBackup } from '../services/backup.ts';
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
  /** Envoie ses changements et récupère les recettes des autres. */
  sync: () => Promise<SyncResult>;
  /** Idem sans attendre ni signaler l'échec (hors connexion) : ce sera retenté. */
  syncSoon: () => void;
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

  const sync = useCallback(async () => {
    try {
      return await runSync();
    } finally {
      await refresh();
    }
  }, [refresh]);

  const syncSoon = useCallback(() => {
    sync().catch((error: unknown) => console.warn('Synchronisation reportée', error));
  }, [sync]);

  // À l'ouverture et à chaque retour dans l'application. La tâche de fond a aussi pu
  // modifier l'état de sauvegarde pendant l'absence.
  useEffect(() => {
    if (!session) return;
    syncSoon();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void refresh();
      syncSoon();
    });
    return () => subscription.remove();
  }, [session, refresh, syncSoon]);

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
            sync,
            syncSoon,
          }
        : null,
    [session, data, pinHash, pin, savePin, filters, run, refresh, sync, syncSoon],
  );

  return value ? <AppContext value={value}>{children}</AppContext> : null;
}
