import type { Unit } from './units.ts';

export type AisleKey = 'produce' | 'fresh' | 'pantry' | 'frozen' | 'other';

/** Ordre du parcours en magasin. */
export const AISLES: readonly { key: AisleKey; label: string }[] = [
  { key: 'produce', label: 'Fruits & Légumes' },
  { key: 'fresh', label: 'Frais' },
  { key: 'pantry', label: 'Épicerie' },
  { key: 'frozen', label: 'Surgelés' },
  { key: 'other', label: 'Autres' },
];

export type Ingredient = { id: string; name: string; category: AisleKey };

export type RecipeIngredient = { ingredientId: string; quantity: number | null; unit: Unit };

export type Recipe = {
  id: string;
  title: string;
  defaultServings: number;
  instructions: string[];
  imagePath: string | null;
  tags: string[];
  durationMinutes: number | null;
  ownerDeviceId: string;
  ownerPinHash: string;
  lastModified: number;
  ingredients: RecipeIngredient[];
};

export type MealPlanEntry = { id: string; recipeId: string; servings: number; lastModified: number };

export type ShoppingEntry = {
  id: string;
  /** null pour un ajout manuel. */
  ingredientId: string | null;
  customName: string | null;
  category: AisleKey;
  totalQuantity: number | null;
  unit: Unit;
  isChecked: boolean;
  lastModified: number;
};

export type SyncState = { isDirty: boolean; lastBackupAt: number | null };
