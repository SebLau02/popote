import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { syncAll, syncIfDirty } from '../data/usecases.ts';
import { api, BACKUP_INTERVAL_DAYS } from './config.ts';
import { getStore } from './database.ts';
import { getDeviceId } from './identity.ts';
import { photos } from './images.ts';

const TASK = 'popote-backup';

// Une seule synchronisation à la fois.
let tail: Promise<unknown> = Promise.resolve();
function queued<T>(task: () => Promise<T>): Promise<T> {
  const result = tail.then(task);
  tail = result.catch(() => undefined);
  return result;
}

/** Envoi seul, pour la tâche de fond. */
const runBackup = () =>
  queued(async () => syncIfDirty(await getStore(), api, await getDeviceId(), photos));

/** Envoi puis réception des recettes des autres. */
export const runSync = () =>
  queued(async () => syncAll(await getStore(), api, await getDeviceId(), photos));

// La tâche doit être définie au chargement du module.
TaskManager.defineTask(TASK, async () => {
  try {
    await runBackup();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function scheduleBackup(): Promise<void> {
  try {
    if (!(await TaskManager.isAvailableAsync())) return;
    await BackgroundTask.registerTaskAsync(TASK, {
      minimumInterval: BACKUP_INTERVAL_DAYS * 24 * 60,
    });
  } catch (error) {
    // Indisponible dans Expo Go : la sauvegarde manuelle reste possible.
    console.warn('Sauvegarde automatique indisponible', error);
  }
}
