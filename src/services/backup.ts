import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { syncIfDirty } from '../data/usecases.ts';
import { api, BACKUP_INTERVAL_DAYS } from './config.ts';
import { getStore } from './database.ts';
import { getDeviceId } from './identity.ts';

const TASK = 'popote-backup';

export const runBackup = async () => syncIfDirty(await getStore(), api, await getDeviceId());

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
