import assert from 'node:assert/strict';
import { test } from 'node:test';

import { INGREDIENT_CATALOG } from '../domain/ingredientCatalog.ts';
import { DEMO_RECIPES } from './demoData.ts';
import { createDemoStore } from './demoStore.ts';

test('démo : les ingrédients des recettes existent', () => {
  const known = new Set(INGREDIENT_CATALOG.map((item) => item.id));
  const unknown = DEMO_RECIPES.flatMap((r) => r.ingredients)
    .map((line) => line.ingredientId)
    .filter((id) => !known.has(id));
  assert.deepEqual(unknown, []);
});

test('démo : liste pré-remplie, modifiable puis réinitialisable', async () => {
  const store = createDemoStore();
  const initial = await store.load();
  assert.equal(initial.mealPlan.length, 2);
  assert.equal(initial.shopping.filter((e) => e.isChecked).length, 1);

  await store.unplanRecipe('curry-pois-chiches');
  await store.unplanRecipe('pates-courgette');
  assert.deepEqual(
    (await store.load()).shopping.map((e) => e.customName),
    ['Éponges'],
  );

  store.reset();
  assert.equal((await store.load()).shopping.length, initial.shopping.length);
});
