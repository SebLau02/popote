import { createApi } from '../data/api.ts';

export const DEVELOPER_EMAIL = 'sebastien.lau2021@gmail.com';

export const BACKUP_INTERVAL_DAYS = 3;

export const LATEST_RELEASE_URL = 'https://github.com/SebLau02/popote/releases/latest';

// Renseignés dans .env.local (non versionné).
const baseUrl = process.env.EXPO_PUBLIC_API_URL;
const token = process.env.EXPO_PUBLIC_API_TOKEN;

/** null tant que la sauvegarde en ligne n'est pas configurée. */
export const api = baseUrl && token ? createApi({ baseUrl, token }) : null;
