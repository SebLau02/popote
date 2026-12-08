import assert from 'node:assert/strict';
import { test } from 'node:test';

import { filterRecipes, NO_FILTERS, pickRandom } from './filter.ts';
import { generatePin, isValidPin } from './pin.ts';
import { formatDuration, formatRecipeQuantity } from './quantities.ts';
import { aggregatePlan, buildShoppingList, groupByAisle } from './shopping.ts';
import { parseQuantity, parseTags, slugify } from './text.ts';
import type { Ingredient, Recipe, ShoppingEntry } from './types.ts';

const ingredients: Ingredient[] = [
  { id: 'oignon', name: 'Oignon', category: 'produce' },
  { id: 'riz', name: 'Riz', category: 'pantry' },
  { id: 'lait', name: 'Lait', category: 'fresh' },
  { id: 'sel', name: 'Sel', category: 'pantry' },
];

function recipe(id: string, lines: Recipe['ingredients'], extra: Partial<Recipe> = {}): Recipe {
  return {
    id,
    title: id,
    defaultServings: 4,
    instructions: [],
    imagePath: null,
    tags: [],
    durationMinutes: null,
    ownerDeviceId: 'a',
    ownerPinHash: 'h',
    lastModified: 0,
    ingredients: lines,
    ...extra,
  };
}

const curry = recipe(
  'Curry',
  [
    { ingredientId: 'oignon', quantity: 1, unit: 'pièce' },
    { ingredientId: 'riz', quantity: 300, unit: 'g' },
    { ingredientId: 'lait', quantity: 40, unit: 'cl' },
    { ingredientId: 'sel', quantity: null, unit: '' },
  ],
  { tags: ['Végétarien'] },
);
const risotto = recipe('Risotto', [
  { ingredientId: 'oignon', quantity: 2, unit: '' },
  { ingredientId: 'riz', quantity: 1, unit: 'kg' },
  { ingredientId: 'sel', quantity: 1, unit: 'pincée' },
]);

test('agrège par ingrédient et unité compatible, selon les portions', () => {
  const items = aggregatePlan(
    [
      { recipeId: 'Curry', servings: 2 },
      { recipeId: 'Risotto', servings: 4 },
    ],
    [curry, risotto],
    ingredients,
  );
  const byId = Object.fromEntries(items.map((item) => [item.ingredientId, item]));
  assert.equal(items.length, 4);
  // 0,5 pièce + 2 → 3 (arrondi à l'achat)
  assert.deepEqual([byId.oignon!.quantity, byId.oignon!.unit], [3, 'pièce']);
  // 150 g + 1 kg
  assert.deepEqual([byId.riz!.quantity, byId.riz!.unit], [1.15, 'kg']);
  assert.deepEqual([byId.lait!.quantity, byId.lait!.unit], [20, 'cl']);
  assert.deepEqual(byId.sel!.sources, ['Risotto', 'Curry']);
});

test('garde les cases cochées sauf si la quantité augmente, et les ajouts manuels', () => {
  const manual: ShoppingEntry = {
    id: 'm1',
    ingredientId: null,
    customName: 'Éponges',
    category: 'other',
    totalQuantity: null,
    unit: '',
    isChecked: true,
    lastModified: 0,
  };
  const list = (servings: number, previous: ShoppingEntry[]) =>
    buildShoppingList(
      aggregatePlan([{ recipeId: 'Curry', servings }], [curry], ingredients),
      previous,
      1,
    );
  const checked = [...list(4, []).map((entry) => ({ ...entry, isChecked: true })), manual];
  assert.ok(list(2, checked).every((entry) => entry.isChecked));
  const more = list(8, checked);
  assert.equal(more.find((entry) => entry.ingredientId === 'riz')!.isChecked, false);
  assert.equal(more.find((entry) => entry.id === 'm1')!.isChecked, true);
});

test('trie par rayon dans le parcours magasin', () => {
  const groups = groupByAisle(ingredients);
  assert.deepEqual(
    groups.map((group) => group.aisle),
    ['produce', 'fresh', 'pantry'],
  );
  assert.deepEqual(
    groups[2]!.items.map((item) => item.name),
    ['Riz', 'Sel'],
  );
});

test('filtre par texte, tag et ingrédients (ET / OU)', () => {
  const all = [curry, risotto];
  const ids = (filters: Partial<typeof NO_FILTERS>) =>
    filterRecipes(all, { ...NO_FILTERS, ...filters }).map((r) => r.id);
  assert.deepEqual(ids({ query: 'vegetarien' }), ['Curry']);
  assert.deepEqual(ids({ ingredientIds: ['riz', 'lait'], mode: 'all' }), ['Curry']);
  assert.deepEqual(ids({ ingredientIds: ['riz', 'lait'], mode: 'any' }), ['Curry', 'Risotto']);
  assert.deepEqual(ids({ tags: [curry.tags[0]!] }), ['Curry']);
  assert.deepEqual(ids({ tags: ['Inconnu'] }), []);
});

test('tirage au hasard : ne répète pas, gère la liste vide', () => {
  assert.equal(pickRandom([curry, risotto], 'Curry')!.id, 'Risotto');
  assert.equal(pickRandom([curry], 'Curry')!.id, 'Curry');
  assert.equal(pickRandom([]), null);
});

test('formats et saisies', () => {
  assert.equal(formatRecipeQuantity(0.25, 'pièce', 1, 4), '1 pièce');
  assert.equal(formatRecipeQuantity(600, 'g', 4, 8), '1,2 kg');
  assert.equal(formatRecipeQuantity(null, '', 4, 8), '');
  assert.equal(formatDuration(70), '1 h 10');
  assert.equal(parseQuantity('1,5'), 1.5);
  assert.equal(parseQuantity('abc'), null);
  assert.deepEqual(parseTags('Four, rapide, four, '), ['Four', 'rapide']);
  assert.equal(slugify('Bœuf haché'), 'boeuf-hache');
});

test('code à 6 chiffres', () => {
  const bytes = [255, 3, 14, 250, 99, 7, 0, 1];
  let offset = 0;
  const pin = generatePin((count) =>
    Uint8Array.from({ length: count }, () => bytes[offset++ % bytes.length]!),
  );
  assert.equal(pin, '349701');
  assert.ok(isValidPin(pin));
  assert.equal(isValidPin('1234'), false);
});
