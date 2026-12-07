export const UNITS = [
  '',
  'pièce',
  'g',
  'kg',
  'ml',
  'cl',
  'L',
  'c. à café',
  'c. à soupe',
  'botte',
  'pincée',
] as const;

export type Unit = (typeof UNITS)[number];

/** Deux unités sont compatibles si elles sont de la même famille. */
export type UnitFamily = 'count' | 'mass' | 'volume' | 'spoon' | 'bunch' | 'pinch';

const TABLE: Record<Unit, { family: UnitFamily; factor: number }> = {
  '': { family: 'count', factor: 1 },
  'pièce': { family: 'count', factor: 1 },
  g: { family: 'mass', factor: 1 },
  kg: { family: 'mass', factor: 1000 },
  ml: { family: 'volume', factor: 1 },
  cl: { family: 'volume', factor: 10 },
  L: { family: 'volume', factor: 1000 },
  'c. à café': { family: 'spoon', factor: 1 },
  'c. à soupe': { family: 'spoon', factor: 3 },
  botte: { family: 'bunch', factor: 1 },
  'pincée': { family: 'pinch', factor: 1 },
};

export const unitFamily = (unit: Unit): UnitFamily => TABLE[unit].family;

export const toBase = (quantity: number, unit: Unit): number => quantity * TABLE[unit].factor;

/** Repasse d'une quantité de base (g, ml, c. à café…) à l'unité la plus lisible. */
export function fromBase(
  family: UnitFamily,
  base: number,
  countUnit: '' | 'pièce' = '',
): { quantity: number; unit: Unit } {
  switch (family) {
    case 'mass':
      return base >= 1000 ? { quantity: base / 1000, unit: 'kg' } : { quantity: base, unit: 'g' };
    case 'volume':
      if (base >= 1000) return { quantity: base / 1000, unit: 'L' };
      return base >= 10 ? { quantity: base / 10, unit: 'cl' } : { quantity: base, unit: 'ml' };
    case 'spoon':
      return base >= 3
        ? { quantity: base / 3, unit: 'c. à soupe' }
        : { quantity: base, unit: 'c. à café' };
    case 'bunch':
      return { quantity: base, unit: 'botte' };
    case 'pinch':
      return { quantity: base, unit: 'pincée' };
    case 'count':
      return { quantity: base, unit: countUnit };
  }
}
