import { formatQuantity } from '../domain/quantities.ts';
import { aggregatePlan, groupByAisle } from '../domain/shopping.ts';
import { useApp } from './AppProvider.tsx';

/** La liste de courses prête à afficher, par rayon. */
export function useShoppingList() {
  const { data } = useApp();
  const sources = new Map(
    aggregatePlan(data.mealPlan, data.recipes, data.ingredients).map((item) => [
      item.id,
      item.sources,
    ]),
  );
  const names = new Map(data.ingredients.map((item) => [item.id, item.name]));
  const groups = groupByAisle(
    data.shopping.map((entry) => {
      const from = sources.get(entry.id) ?? [];
      return {
        ...entry,
        name: entry.customName ?? names.get(entry.ingredientId ?? '') ?? '',
        quantity: formatQuantity(entry.totalQuantity, entry.unit),
        source: from.length > 1 ? `${from.length} recettes` : (from[0] ?? ''),
      };
    }),
  );
  return {
    groups,
    total: data.shopping.length,
    done: data.shopping.filter((entry) => entry.isChecked).length,
  };
}
