/** Minuscules sans accents, pour comparer des saisies. */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/gi, 'oe')
    .toLowerCase()
    .trim();
}

/** Identifiant stable d'un ingrédient : identique d'un téléphone à l'autre. */
export function slugify(value: string): string {
  return normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseTags(value: string): string[] {
  const tags = new Map<string, string>();
  for (const raw of value.split(',')) {
    const tag = raw.trim();
    if (tag && !tags.has(normalize(tag))) tags.set(normalize(tag), tag);
  }
  return [...tags.values()];
}

/** Accepte « 1,5 » comme « 1.5 ». Renvoie null si vide ou invalide. */
export function parseQuantity(value: string): number | null {
  const text = value.trim().replace(',', '.');
  if (!/^\d*\.?\d+$/.test(text)) return null;
  const number = Number(text);
  return number > 0 ? number : null;
}
