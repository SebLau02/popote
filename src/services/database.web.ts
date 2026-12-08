import { demoStore } from '../data/demoStore.ts';
import type { Store } from '../data/store.ts';

// La démo n'a pas les actions de création, de PIN ni de synchro du Store mobile.
export const getStore = async () => demoStore as unknown as Store;
