import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import type { Api } from './api.ts';
import type { Db } from './db.ts';
import { migrate } from './migrations.ts';
import { createStore, ReadOnlyRecipeError, type RecipeInput } from './store.ts';
import { recoverWithPin, syncIfDirty } from './usecases.ts';

function memoryDb(): Db {
  const sqlite = new DatabaseSync(':memory:');
  return {
    execAsync: async (source) => sqlite.exec(source),
    runAsync: async (source, params) => ({
      changes: Number(sqlite.prepare(source).run(...params).changes),
    }),
    getAllAsync: async <T>(source: string, params: (string | number | null)[]) =>
      sqlite.prepare(source).all(...params) as T[],
    getFirstAsync: async <T>(source: string, params: (string | number | null)[]) =>
      (sqlite.prepare(source).get(...params) as T | undefined) ?? null,
    withTransactionAsync: async (task) => {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

async function newStore() {
  const db = memoryDb();
  await migrate(db);
  let id = 0;
  let clock = 0;
  return createStore(db, { now: () => ++clock, newId: () => `id${++id}` });
}

const input: RecipeInput = {
  title: 'Curry',
  defaultServings: 4,
  instructions: ['Cuire.'],
  imagePath: null,
  tags: ['Rapide'],
  durationMinutes: 30,
  ingredients: [
    { name: 'Riz basmati', category: 'pantry', quantity: 300, unit: 'g' },
    { name: 'Tofu fumé', category: 'fresh', quantity: 200, unit: 'g' },
  ],
};
const owner = { deviceId: 'old', pinHash: 'h1' };

test('recette, planning et liste de courses restent cohérents', async () => {
  const store = await newStore();
  assert.equal((await store.getSyncState()).isDirty, false);

  const id = await store.saveRecipe(input, owner);
  await store.planRecipe(id, 8);
  await store.addManualItem({ name: 'Éponges', quantity: 2, unit: '', category: 'other' });
  let data = await store.load();
  assert.equal(data.sync.isDirty, true);
  assert.equal(data.shopping.length, 3);
  assert.equal(data.shopping.find((e) => e.ingredientId === 'riz-basmati')!.totalQuantity, 600);

  await store.setChecked('ing:riz-basmati:mass', true);
  await store.planRecipe(id, 4);
  data = await store.load();
  assert.equal(data.mealPlan.length, 1);
  assert.equal(data.shopping.find((e) => e.id === 'ing:riz-basmati:mass')!.isChecked, true);

  await store.deleteRecipe(id, 'old');
  data = await store.load();
  assert.equal(data.mealPlan.length, 0);
  assert.deepEqual(
    data.shopping.map((e) => e.customName),
    ['Éponges'],
  );
});

test("une recette d'un autre appareil est en lecture seule", async () => {
  const store = await newStore();
  const id = await store.saveRecipe(input, owner);
  await assert.rejects(
    store.saveRecipe(input, { deviceId: 'new', pinHash: 'h2' }, id),
    ReadOnlyRecipeError,
  );
  await assert.rejects(store.deleteRecipe(id, 'new'), ReadOnlyRecipeError);
});

test("un nouveau code remplace l'ancien sur les recettes de l'appareil", async () => {
  const store = await newStore();
  await store.saveRecipe(input, owner);
  await store.markBackedUp((await store.getSyncState()).revision, 1);

  await store.changePin('old', 'h2');
  assert.equal((await store.getSyncState()).isDirty, true);
  assert.equal((await store.claimRecipes('h1', 'new')).found, 0);
  assert.equal((await store.claimRecipes('h2', 'new')).claimed, 1);
});

test('synchro : rien sans changement, reste en attente si écriture pendant envoi', async () => {
  const store = await newStore();
  let pushes = 0;
  let duringPush = async () => {};
  const api = {
    pushBackup: async () => {
      pushes++;
      await duringPush();
    },
  } as unknown as Api;

  assert.equal(await syncIfDirty(store, api, 'old'), 'clean');
  assert.equal(pushes, 0);

  const id = await store.saveRecipe(input, owner);
  assert.equal(await syncIfDirty(store, null, 'old'), 'unconfigured');
  duringPush = () => store.planRecipe(id, 2);
  assert.equal(await syncIfDirty(store, api, 'old', () => 99), 'sent');
  assert.deepEqual(await store.load().then((d) => d.sync), { isDirty: true, lastBackupAt: 99 });

  duringPush = async () => {};
  await syncIfDirty(store, api, 'old');
  assert.equal((await store.getSyncState()).isDirty, false);
});

test('changement de téléphone : téléchargement puis récupération par code', async () => {
  const oldPhone = await newStore();
  await oldPhone.saveRecipe(input, owner);
  const { backup } = await oldPhone.exportBackup('old');

  const newPhone = await newStore();
  const api = { fetchRecipes: async () => backup } as unknown as Api;
  assert.deepEqual(await recoverWithPin(newPhone, api, 'new', 'h1'), { found: 1, claimed: 1 });
  const data = await newPhone.load();
  assert.equal(data.recipes[0]!.ownerDeviceId, 'new');
  assert.equal(data.recipes[0]!.ingredients.length, 2);
  assert.equal(data.sync.isDirty, true);
  assert.deepEqual(await recoverWithPin(newPhone, null, 'new', 'faux'), { found: 0, claimed: 0 });
});

test('code oublié : transfert manuel côté serveur puis nouveau téléchargement', async () => {
  const oldPhone = await newStore();
  await oldPhone.saveRecipe(input, owner);
  const { backup } = await oldPhone.exportBackup('old');
  const anonymous = {
    ...backup,
    recipes: backup.recipes.map((r) => ({ ...r, ownerPinHash: '' })),
  };

  const newPhone = await newStore();
  await newPhone.importCatalog(anonymous, 'new');
  assert.equal((await newPhone.load()).recipes[0]!.ownerDeviceId, 'old');

  await newPhone.importCatalog(
    { ...anonymous, recipes: anonymous.recipes.map((r) => ({ ...r, ownerDeviceId: 'new' })) },
    'new',
  );
  assert.equal((await newPhone.load()).recipes[0]!.ownerDeviceId, 'new');
});
