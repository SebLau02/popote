import { INGREDIENT_CATALOG } from '../domain/ingredientCatalog.ts';
import { aggregatePlan, buildShoppingList } from '../domain/shopping.ts';
import type { MealPlanEntry, ShoppingEntry } from '../domain/types.ts';
import { DEMO_RECIPES } from './demoData.ts';
import type { ManualItemInput, Snapshot, Store } from './store.ts';

type DemoStore = Pick<
  Store,
  'load' | 'planRecipe' | 'unplanRecipe' | 'setChecked' | 'addManualItem' | 'removeManualItem'
> & { reset: () => void };

const byName = (a: string, b: string) => a.localeCompare(b, 'fr');

/** Données en mémoire de la démo web : tout repart de zéro au rechargement. */
export function createDemoStore(): DemoStore {
  const recipes = [...DEMO_RECIPES].sort((a, b) => byName(a.title, b.title));
  const ingredients = [...INGREDIENT_CATALOG].sort((a, b) => byName(a.name, b.name));
  let mealPlan: MealPlanEntry[] = [];
  let shopping: ShoppingEntry[] = [];
  let lastId = 0;
  const newId = () => `demo-${++lastId}`;

  const rebuild = () => {
    shopping = buildShoppingList(
      aggregatePlan(mealPlan, recipes, ingredients),
      shopping,
      Date.now(),
    );
  };

  const plan = (recipeId: string, servings: number) => {
    const entry = { recipeId, servings, lastModified: Date.now() };
    mealPlan = mealPlan.some((other) => other.recipeId === recipeId)
      ? mealPlan.map((other) => (other.recipeId === recipeId ? { ...other, ...entry } : other))
      : [...mealPlan, { id: newId(), ...entry }];
    rebuild();
  };

  const addItem = ({ name, quantity, unit, category }: ManualItemInput) => {
    shopping = [
      ...shopping,
      {
        id: newId(),
        ingredientId: null,
        customName: name.trim(),
        category,
        totalQuantity: quantity,
        unit,
        isChecked: false,
        lastModified: Date.now(),
      },
    ];
  };

  const check = (id: string, checked: boolean) => {
    shopping = shopping.map((entry) =>
      entry.id === id ? { ...entry, isChecked: checked } : entry,
    );
  };

  /** Planning et liste de courses prêts à tester. */
  const reset = () => {
    mealPlan = [];
    shopping = [];
    plan('curry-pois-chiches', 4);
    plan('pates-courgette', 2);
    addItem({ name: 'Éponges', quantity: 2, unit: '', category: 'other' });
    check('ing:riz-basmati:mass', true);
  };
  reset();

  return {
    reset,
    load: async (): Promise<Snapshot> => ({
      recipes,
      ingredients,
      mealPlan,
      shopping,
      sync: { isDirty: false, lastBackupAt: null },
    }),
    planRecipe: async (recipeId, servings) => plan(recipeId, servings),
    unplanRecipe: async (recipeId) => {
      mealPlan = mealPlan.filter((entry) => entry.recipeId !== recipeId);
      rebuild();
    },
    setChecked: async (id, checked) => check(id, checked),
    addManualItem: async (item) => addItem(item),
    removeManualItem: async (id) => {
      shopping = shopping.filter((entry) => entry.id !== id || entry.ingredientId !== null);
    },
  };
}

export const demoStore = createDemoStore();
