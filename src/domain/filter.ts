import { normalize } from './text.ts';
import type { Recipe } from './types.ts';

export type IngredientMode = 'all' | 'any';

export type RecipeFilters = {
  query: string;
  ingredientIds: string[];
  mode: IngredientMode;
};

export const NO_FILTERS: RecipeFilters = { query: '', ingredientIds: [], mode: 'all' };

export function filterRecipes(recipes: Recipe[], filters: RecipeFilters): Recipe[] {
  const query = normalize(filters.query);
  return recipes.filter((recipe) => {
    if (query && ![recipe.title, ...recipe.tags].some((text) => normalize(text).includes(query))) {
      return false;
    }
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
