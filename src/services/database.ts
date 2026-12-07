import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

import { migrate } from '../data/migrations.ts';
import { createStore, type Store } from '../data/store.ts';

let opening: Promise<Store> | null = null;

async function open(): Promise<Store> {
  const db = await SQLite.openDatabaseAsync('popote.db');
  await migrate(db);
  return createStore(db, { now: Date.now, newId: () => Crypto.randomUUID() });
}

/** Une seule base ouverte, partagée par l'écran et la tâche de fond. */
export function getStore(): Promise<Store> {
  opening ??= open().catch((error: unknown) => {
    opening = null;
    throw error;
  });
  return opening;
}
