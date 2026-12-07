import { roundForShopping, scaleQuantity } from './quantities.ts';
import { AISLES } from './types.ts';
import type { AisleKey, Ingredient, MealPlanEntry, Recipe, ShoppingEntry } from './types.ts';
import { fromBase, toBase, unitFamily, type Unit, type UnitFamily } from './units.ts';

export type AggregatedItem = {
  id: string;
  ingredientId: string;
  category: AisleKey;
  quantity: number | null;
  unit: Unit;
  /** Titres des recettes qui demandent cet ingrédient. */
  sources: string[];
};

type Total = {
  ingredient: Ingredient;
  family: UnitFamily | null;
  base: number;
  countUnit: '' | 'pièce';
  sources: Set<string>;
};

const itemId = (ingredientId: string, family: UnitFamily | null) =>
  `ing:${ingredientId}:${family ?? 'none'}`;

/** Fusionne les ingrédients du planning : même ingrédient et unités compatibles. */
export function aggregatePlan(
  plan: Pick<MealPlanEntry, 'recipeId' | 'servings'>[],
  recipes: Recipe[],
  ingredients: Ingredient[],
): AggregatedItem[] {
  const recipeById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const ingredientById = new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const totals = new Map<string, Total>();
  const unquantified: { ingredient: Ingredient; source: string }[] = [];

  const totalFor = (ingredient: Ingredient, family: UnitFamily | null): Total => {
    const id = itemId(ingredient.id, family);
    let total = totals.get(id);
    if (!total) {
      total = { ingredient, family, base: 0, countUnit: '', sources: new Set() };
      totals.set(id, total);
    }
    return total;
  };

  for (const entry of plan) {
    const recipe = recipeById.get(entry.recipeId);
    if (!recipe) continue;
    for (const line of recipe.ingredients) {
      const ingredient = ingredientById.get(line.ingredientId);
      if (!ingredient) continue;
      const scaled = scaleQuantity(line.quantity, recipe.defaultServings, entry.servings);
      if (scaled === null) {
        unquantified.push({ ingredient, source: recipe.title });
        continue;
      }
      const total = totalFor(ingredient, unitFamily(line.unit));
      total.base += toBase(scaled, line.unit);
      if (line.unit === 'pièce') total.countUnit = 'pièce';
      total.sources.add(recipe.title);
    }
  }

  // Un ingrédient sans quantité (« sel ») rejoint la ligne chiffrée si elle existe.
  for (const { ingredient, source } of unquantified) {
    const existing = [...totals.values()].find((total) => total.ingredient.id === ingredient.id);
    (existing ?? totalFor(ingredient, null)).sources.add(source);
  }

  return [...totals.entries()].map(([id, total]) => {
    const amount =
      total.family === null ? null : fromBase(total.family, total.base, total.countUnit);
    return {
      id,
      ingredientId: total.ingredient.id,
      category: total.ingredient.category,
      quantity: amount ? roundForShopping(amount.quantity, amount.unit) : null,
      unit: amount?.unit ?? '',
      sources: [...total.sources],
    };
  });
}

function needsMore(previous: ShoppingEntry, item: AggregatedItem): boolean {
  if (item.quantity === null) return false;
  if (previous.totalQuantity === null) return true;
  return toBase(item.quantity, item.unit) > toBase(previous.totalQuantity, previous.unit) + 1e-9;
}

/**
 * Nouvelle liste de courses : lignes issues du planning + ajouts manuels conservés.
 * Un article coché le reste, sauf si la quantité à acheter augmente.
 */
export function buildShoppingList(
  items: AggregatedItem[],
  previous: ShoppingEntry[],
  now: number,
): ShoppingEntry[] {
  const previousById = new Map(previous.map((entry) => [entry.id, entry]));
  const generated = items.map((item): ShoppingEntry => {
    const before = previousById.get(item.id);
    return {
      id: item.id,
      ingredientId: item.ingredientId,
      customName: null,
      category: item.category,
      totalQuantity: item.quantity,
      unit: item.unit,
      isChecked: Boolean(before?.isChecked) && !needsMore(before!, item),
      lastModified: now,
    };
  });
  return [...generated, ...previous.filter((entry) => entry.ingredientId === null)];
}

export type AisleGroup<T> = { aisle: AisleKey; label: string; items: T[] };

/** Regroupe par rayon, dans l'ordre du parcours magasin, puis par nom. */
export function groupByAisle<T extends { category: AisleKey; name: string }>(
  items: T[],
): AisleGroup<T>[] {
  return AISLES.map(({ key, label }) => ({
    aisle: key,
    label,
    items: items
      .filter((item) => item.category === key)
      .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
  })).filter((group) => group.items.length > 0);
}
