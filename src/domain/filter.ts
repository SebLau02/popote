import { normalize } from './text.ts';
import type { Ingredient, Recipe } from './types.ts';

export type IngredientMode = 'all' | 'any';

export type RecipeFilters = {
  query: string;
  ingredientIds: string[];
  mode: IngredientMode;
  /** La recette doit porter tous les tags choisis. */
  tags: string[];
};

export const NO_FILTERS: RecipeFilters = { query: '', ingredientIds: [], mode: 'all', tags: [] };

export function filterRecipes(recipes: Recipe[], filters: RecipeFilters): Recipe[] {
  const query = normalize(filters.query);
  return recipes.filter((recipe) => {
    if (query && ![recipe.title, ...recipe.tags].some((text) => normalize(text).includes(query))) {
      return false;
    }
    if (!filters.tags.every((tag) => recipe.tags.includes(tag))) return false;
    if (filters.ingredientIds.length === 0) return true;
    const owned = new Set(recipe.ingredients.map((line) => line.ingredientId));
    return filters.mode === 'all'
      ? filters.ingredientIds.every((id) => owned.has(id))
      : filters.ingredientIds.some((id) => owned.has(id));
  });
}

/** Tirage au sort, en évitant de retomber sur la recette déjà affichée. */
export function pickRandom<T extends { id: string }>(
  items: T[],
  excludeId?: string,
  random: () => number = Math.random,
): T | null {
  const others = items.filter((item) => item.id !== excludeId);
  const pool = others.length > 0 ? others : items;
  return pool[Math.floor(random() * pool.length)] ?? null;
}

/** Les ingrédients du catalogue, les plus présents en premier. */
export function ingredientUsage(recipes: Recipe[], ingredients: Ingredient[]) {
  const usage = new Map<string, number>();
  for (const recipe of recipes) {
    for (const id of new Set(recipe.ingredients.map((line) => line.ingredientId))) {
      usage.set(id, (usage.get(id) ?? 0) + 1);
    }
  }
  return ingredients
    .flatMap((ingredient) => {
      const count = usage.get(ingredient.id);
      return count ? [{ ingredient, count }] : [];
    })
    .sort((a, b) => b.count - a.count);
}

/** Précise le compte affiché au-dessus du catalogue. */
export const criterionLabel = ({ ingredientIds, mode }: RecipeFilters) =>
  ingredientIds.length === 0
    ? ''
    : mode === 'all'
      ? ' avec tous les ingrédients choisis'
      : ' avec au moins un ingrédient choisi';

export const toggle = <T>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((other) => other !== value) : [...list, value];
