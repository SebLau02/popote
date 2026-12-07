import { fromBase, toBase, unitFamily, type Unit } from './units.ts';

// Marge contre les erreurs d'arrondi flottant avant un arrondi supérieur.
const EPSILON = 1e-9;
const ceilTo = (value: number, step: number) => Math.ceil(value / step - EPSILON) * step;
const roundTo = (value: number, decimals: number) =>
  Math.round(value * 10 ** decimals) / 10 ** decimals;

function roundMeasure(quantity: number, unit: Unit): number {
  if (unit === 'g' || unit === 'ml') return roundTo(quantity, quantity >= 10 ? 0 : 1);
  if (unit === 'cl') return roundTo(quantity, 1);
  return roundTo(quantity, 2);
}

export function scaleQuantity(
  quantity: number | null,
  defaultServings: number,
  servings: number,
): number | null {
  return quantity === null ? null : (quantity * servings) / defaultServings;
}

/** Arrondi d'une quantité à acheter : on ne prend pas un quart d'oignon. */
export function roundForShopping(quantity: number, unit: Unit): number {
  const family = unitFamily(unit);
  if (family === 'count' || family === 'bunch' || family === 'pinch') return ceilTo(quantity, 1);
  if (family === 'spoon') return ceilTo(quantity, 0.5);
  return roundMeasure(quantity, unit);
}

export function formatNumber(value: number): string {
  return String(roundTo(value, 2)).replace('.', ',');
}

const PLURALS: Partial<Record<Unit, string>> = {
  'pièce': 'pièces',
  botte: 'bottes',
  'pincée': 'pincées',
};

export function formatQuantity(quantity: number | null, unit: Unit): string {
  if (quantity === null) return '';
  const label = quantity > 1 ? (PLURALS[unit] ?? unit) : unit;
  return label ? `${formatNumber(quantity)} ${label}` : formatNumber(quantity);
}

/** Quantité affichée sur la fiche recette, ajustée au nombre de portions. */
export function formatRecipeQuantity(
  quantity: number | null,
  unit: Unit,
  defaultServings: number,
  servings: number,
): string {
  const scaled = scaleQuantity(quantity, defaultServings, servings);
  if (scaled === null) return '';
  const family = unitFamily(unit);
  if (family === 'mass' || family === 'volume') {
    const base = toBase(scaled, unit);
    const best = base >= 1000 ? fromBase(family, base) : { quantity: scaled, unit };
    return formatQuantity(roundMeasure(best.quantity, best.unit), best.unit);
  }
  const step = unit === '' ? 1 : 0.5;
  return formatQuantity(ceilTo(scaled, step), unit);
}

export function formatDuration(minutes: number | null): string {
  if (!minutes) return '';
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  const hours = Math.floor(minutes / 60);
  return rest ? `${hours} h ${String(rest).padStart(2, '0')}` : `${hours} h`;
}

export const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;
