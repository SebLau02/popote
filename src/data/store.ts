import { aggregatePlan, buildShoppingList } from '../domain/shopping.ts';
import { slugify } from '../domain/text.ts';
import type {
  AisleKey,
  Ingredient,
  MealPlanEntry,
  Recipe,
  ShoppingEntry,
  SyncState,
} from '../domain/types.ts';
import type { Unit } from '../domain/units.ts';
import type { Db } from './db.ts';

export type RecipeInput = {
  title: string;
  defaultServings: number;
  instructions: string[];
  imagePath: string | null;
  tags: string[];
  durationMinutes: number | null;
  ingredients: { name: string; category: AisleKey; quantity: number | null; unit: Unit }[];
};

export type ManualItemInput = {
  name: string;
  quantity: number | null;
  unit: Unit;
  category: AisleKey;
};

export type Owner = { deviceId: string; pinHash: string };

export type Snapshot = {
  recipes: Recipe[];
  ingredients: Ingredient[];
  mealPlan: MealPlanEntry[];
  shopping: ShoppingEntry[];
  sync: SyncState;
};

export type Catalog = { recipes: Recipe[]; ingredients: Ingredient[] };

export type Backup = Catalog & {
  deviceId: string;
  mealPlan: MealPlanEntry[];
  shopping: ShoppingEntry[];
};

type RecipeRow = {
  id: string;
  title: string;
  default_servings: number;
  instructions: string;
  image_path: string | null;
  tags: string;
  duration_minutes: number | null;
  owner_device_id: string;
  owner_pin_hash: string;
  last_modified: number;
};

type LineRow = { recipe_id: string; ingredient_id: string; quantity: number | null; unit: Unit };

type PlanRow = { id: string; recipe_id: string; selected_servings: number; last_modified: number };

type ShoppingRow = {
  id: string;
  ingredient_id: string | null;
  custom_name: string | null;
  category: AisleKey;
  total_quantity: number | null;
  unit: Unit;
  is_checked: number;
  last_modified: number;
};

export class ReadOnlyRecipeError extends Error {
  constructor() {
    super('Cette recette a été créée sur un autre appareil.');
  }
}

export type Store = ReturnType<typeof createStore>;

export function createStore(db: Db, deps: { now: () => number; newId: () => string }) {
  const { now, newId } = deps;

  // Les accès sont sérialisés : une transaction SQLite ne peut pas s'imbriquer.
  let tail: Promise<unknown> = Promise.resolve();
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = tail.then(task);
    tail = result.catch(() => undefined);
    return result;
  }

  function transaction<T>(task: () => Promise<T>): Promise<T> {
    return enqueue(async () => {
      let result!: T;
      await db.withTransactionAsync(async () => {
        result = await task();
      });
      return result;
    });
  }

  /** À appeler après toute écriture applicative. */
  const touch = () =>
    db.runAsync('UPDATE sync_state SET is_dirty = 1, revision = revision + 1 WHERE id = 1', []);

  async function readRecipes(): Promise<Recipe[]> {
    const rows = await db.getAllAsync<RecipeRow>(
      'SELECT * FROM recipes ORDER BY title COLLATE NOCASE',
      [],
    );
    const lines = await db.getAllAsync<LineRow>(
      'SELECT * FROM recipe_ingredients ORDER BY recipe_id, position',
      [],
    );
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      defaultServings: row.default_servings,
      instructions: JSON.parse(row.instructions) as string[],
      imagePath: row.image_path,
      tags: JSON.parse(row.tags) as string[],
      durationMinutes: row.duration_minutes,
      ownerDeviceId: row.owner_device_id,
      ownerPinHash: row.owner_pin_hash,
      lastModified: row.last_modified,
      ingredients: lines
        .filter((line) => line.recipe_id === row.id)
        .map((line) => ({
          ingredientId: line.ingredient_id,
          quantity: line.quantity,
          unit: line.unit,
        })),
    }));
  }

  const readIngredients = () =>
    db.getAllAsync<Ingredient>('SELECT * FROM ingredients ORDER BY name COLLATE NOCASE', []);

  async function readPlan(): Promise<MealPlanEntry[]> {
    const rows = await db.getAllAsync<PlanRow>('SELECT * FROM meal_plan ORDER BY rowid', []);
    return rows.map((row) => ({
      id: row.id,
      recipeId: row.recipe_id,
      servings: row.selected_servings,
      lastModified: row.last_modified,
    }));
  }

  async function readShopping(): Promise<ShoppingEntry[]> {
    const rows = await db.getAllAsync<ShoppingRow>('SELECT * FROM shopping_list ORDER BY rowid', []);
    return rows.map((row) => ({
      id: row.id,
      ingredientId: row.ingredient_id,
      customName: row.custom_name,
      category: row.category,
      totalQuantity: row.total_quantity,
      unit: row.unit,
      isChecked: row.is_checked === 1,
      lastModified: row.last_modified,
    }));
  }

  async function readSync() {
    const row = await db.getFirstAsync<{
      is_dirty: number;
      last_backup_timestamp: number | null;
      revision: number;
    }>('SELECT * FROM sync_state WHERE id = 1', []);
    return {
      isDirty: row?.is_dirty === 1,
      lastBackupAt: row?.last_backup_timestamp ?? null,
      revision: row?.revision ?? 0,
    };
  }

  const insertShopping = (entry: ShoppingEntry) =>
    db.runAsync(
      `INSERT INTO shopping_list
         (id, ingredient_id, custom_name, category, total_quantity, unit, is_checked, last_modified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.id,
        entry.ingredientId,
        entry.customName,
        entry.category,
        entry.totalQuantity,
        entry.unit,
        entry.isChecked ? 1 : 0,
        entry.lastModified,
      ],
    );

  async function rebuildShopping() {
    const items = aggregatePlan(await readPlan(), await readRecipes(), await readIngredients());
    const next = buildShoppingList(items, await readShopping(), now());
    await db.runAsync('DELETE FROM shopping_list', []);
    for (const entry of next) await insertShopping(entry);
  }

  const insertIngredient = ({ id, name, category }: Ingredient) =>
    db.runAsync('INSERT OR IGNORE INTO ingredients (id, name, category) VALUES (?, ?, ?)', [
      id,
      name,
      category,
    ]);

  async function writeRecipe(recipe: Recipe) {
    await db.runAsync(
      `INSERT INTO recipes
         (id, title, default_servings, instructions, image_path, tags, duration_minutes,
          owner_device_id, owner_pin_hash, last_modified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         default_servings = excluded.default_servings,
         instructions = excluded.instructions,
         image_path = excluded.image_path,
         tags = excluded.tags,
         duration_minutes = excluded.duration_minutes,
         owner_device_id = excluded.owner_device_id,
         owner_pin_hash = excluded.owner_pin_hash,
         last_modified = excluded.last_modified`,
      [
        recipe.id,
        recipe.title,
        recipe.defaultServings,
        JSON.stringify(recipe.instructions),
        recipe.imagePath,
        JSON.stringify(recipe.tags),
        recipe.durationMinutes,
        recipe.ownerDeviceId,
        recipe.ownerPinHash,
        recipe.lastModified,
      ],
    );
    await db.runAsync('DELETE FROM recipe_ingredients WHERE recipe_id = ?', [recipe.id]);
    for (const [position, line] of recipe.ingredients.entries()) {
      await db.runAsync(
        `INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit, position)
         VALUES (?, ?, ?, ?, ?)`,
        [recipe.id, line.ingredientId, line.quantity, line.unit, position],
      );
    }
  }

  async function assertOwned(recipeId: string, deviceId: string) {
    const row = await db.getFirstAsync<{ owner_device_id: string; image_path: string | null }>(
      'SELECT owner_device_id, image_path FROM recipes WHERE id = ?',
      [recipeId],
    );
    if (!row || row.owner_device_id !== deviceId) throw new ReadOnlyRecipeError();
    return row;
  }

  /** Rattache toutes les recettes de l'appareil au même code. */
  async function stampPin(deviceId: string, pinHash: string) {
    const { changes } = await db.runAsync(
      `UPDATE recipes SET owner_pin_hash = ?, last_modified = ?
       WHERE owner_device_id = ? AND owner_pin_hash <> ?`,
      [pinHash, now(), deviceId, pinHash],
    );
    return changes;
  }

  /** Ce que ce téléphone envoie au serveur : ses recettes, son planning, sa liste. */
  async function readBackup(deviceId: string): Promise<Backup> {
    const recipes = (await readRecipes()).filter((r) => r.ownerDeviceId === deviceId);
    const mealPlan = await readPlan();
    const shopping = await readShopping();
    const used = new Set([
      ...recipes.flatMap((r) => r.ingredients.map((line) => line.ingredientId)),
      ...shopping.flatMap((entry) => (entry.ingredientId ? [entry.ingredientId] : [])),
    ]);
    const ingredients = (await readIngredients()).filter((i) => used.has(i.id));
    return { deviceId, recipes, ingredients, mealPlan, shopping };
  }

  /** Comparable d'un moment à l'autre : la reconstruction de la liste change les horodatages. */
  const fingerprint = async (deviceId: string) =>
    JSON.stringify(await readBackup(deviceId), (key, value: unknown) =>
      key === 'lastModified' ? undefined : value,
    );

  return {
    load: (): Promise<Snapshot> =>
      enqueue(async () => {
        const { isDirty, lastBackupAt } = await readSync();
        return {
          recipes: await readRecipes(),
          ingredients: await readIngredients(),
          mealPlan: await readPlan(),
          shopping: await readShopping(),
          sync: { isDirty, lastBackupAt },
        };
      }),

    /** Crée la recette, ou la met à jour si `id` désigne une recette de cet appareil. */
    saveRecipe: (input: RecipeInput, owner: Owner, id?: string): Promise<string> =>
      transaction(async () => {
        if (id) await assertOwned(id, owner.deviceId);
        const lines: Recipe['ingredients'] = [];
        for (const line of input.ingredients) {
          const ingredientId = slugify(line.name);
          if (!ingredientId) continue;
          await insertIngredient({
            id: ingredientId,
            name: line.name.trim(),
            category: line.category,
          });
          lines.push({ ingredientId, quantity: line.quantity, unit: line.unit });
        }
        const recipeId = id ?? newId();
        await writeRecipe({
          ...input,
          id: recipeId,
          ingredients: lines,
          ownerDeviceId: owner.deviceId,
          ownerPinHash: owner.pinHash,
          lastModified: now(),
        });
        await stampPin(owner.deviceId, owner.pinHash);
        await rebuildShopping();
        await touch();
        return recipeId;
      }),

    /** Renvoie le chemin de l'image devenue inutile. */
    deleteRecipe: (id: string, deviceId: string): Promise<string | null> =>
      transaction(async () => {
        const { image_path } = await assertOwned(id, deviceId);
        await db.runAsync('DELETE FROM recipes WHERE id = ?', [id]);
        await rebuildShopping();
        await touch();
        return image_path;
      }),

    /** Ajoute la recette au planning, ou change son nombre de portions. */
    planRecipe: (recipeId: string, servings: number): Promise<void> =>
      transaction(async () => {
        await db.runAsync(
          `INSERT INTO meal_plan (id, recipe_id, selected_servings, last_modified)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(recipe_id) DO UPDATE SET
             selected_servings = excluded.selected_servings,
             last_modified = excluded.last_modified`,
          [newId(), recipeId, servings, now()],
        );
        await rebuildShopping();
        await touch();
      }),

    unplanRecipe: (recipeId: string): Promise<void> =>
      transaction(async () => {
        await db.runAsync('DELETE FROM meal_plan WHERE recipe_id = ?', [recipeId]);
        await rebuildShopping();
        await touch();
      }),

    setChecked: (id: string, checked: boolean): Promise<void> =>
      transaction(async () => {
        await db.runAsync(
          'UPDATE shopping_list SET is_checked = ?, last_modified = ? WHERE id = ?',
          [checked ? 1 : 0, now(), id],
        );
        await touch();
      }),

    addManualItem: (item: ManualItemInput): Promise<void> =>
      transaction(async () => {
        await insertShopping({
          id: newId(),
          ingredientId: null,
          customName: item.name.trim(),
          category: item.category,
          totalQuantity: item.quantity,
          unit: item.unit,
          isChecked: false,
          lastModified: now(),
        });
        await touch();
      }),

    removeManualItem: (id: string): Promise<void> =>
      transaction(async () => {
        await db.runAsync('DELETE FROM shopping_list WHERE id = ? AND ingredient_id IS NULL', [id]);
        await touch();
      }),

    /** Nouveau code : toutes les recettes de l'appareil passent dessus. */
    changePin: (deviceId: string, pinHash: string): Promise<void> =>
      transaction(async () => {
        if ((await stampPin(deviceId, pinHash)) > 0) await touch();
      }),

    /**
     * Récupération des droits : les recettes portant ce code passent sur cet appareil.
     * `found` compte les recettes du code, `claimed` celles qui ont changé d'appareil.
     */
    claimRecipes: (pinHash: string, deviceId: string) =>
      transaction(async () => {
        const row = await db.getFirstAsync<{ found: number }>(
          'SELECT COUNT(*) AS found FROM recipes WHERE owner_pin_hash = ?',
          [pinHash],
        );
        const found = row?.found ?? 0;
        if (found === 0) return { found: 0, claimed: 0 };
        const { changes: claimed } = await db.runAsync(
          `UPDATE recipes SET owner_device_id = ?, last_modified = ?
           WHERE owner_pin_hash = ? AND owner_device_id <> ?`,
          [deviceId, now(), pinHash, deviceId],
        );
        const stamped = await stampPin(deviceId, pinHash);
        if (claimed + stamped > 0) await touch();
        return { found, claimed };
      }),

    /**
     * Intègre des recettes téléchargées. La copie locale fait foi pour les recettes de cet
     * appareil, sauf si elles ont été reprises ailleurs ; le serveur fait foi pour les autres.
     * `complete` : le catalogue est entier, les recettes des autres qui n'y sont plus sont
     * retirées. Renvoie les chemins des photos devenues inutiles.
     */
    importCatalog: (
      catalog: Catalog,
      deviceId: string,
      { complete = false } = {},
    ): Promise<string[]> =>
      transaction(async () => {
        const { isDirty } = await readSync();
        const before = await fingerprint(deviceId);
        const obsolete: string[] = [];

        for (const ingredient of catalog.ingredients) await insertIngredient(ingredient);
        for (const remote of catalog.recipes) {
          const local = await db.getFirstAsync<{
            owner_device_id: string;
            owner_pin_hash: string;
            image_path: string | null;
            last_modified: number;
          }>(
            `SELECT owner_device_id, owner_pin_hash, image_path, last_modified
             FROM recipes WHERE id = ?`,
            [remote.id],
          );
          if (local?.owner_device_id === deviceId) {
            if (remote.ownerDeviceId === deviceId || remote.lastModified < local.last_modified) {
              continue;
            }
          } else if (!local && remote.ownerDeviceId === deviceId && isDirty) {
            // Peut-être supprimée ici sans que le serveur le sache encore.
            continue;
          }
          await writeRecipe({
            ...remote,
            ownerPinHash: remote.ownerPinHash || (local?.owner_pin_hash ?? ''),
          });
          if (local?.image_path && local.image_path !== remote.imagePath) {
            obsolete.push(local.image_path);
          }
        }

        if (complete) {
          const listed = new Set(catalog.recipes.map((recipe) => recipe.id));
          const others = await db.getAllAsync<{ id: string; image_path: string | null }>(
            'SELECT id, image_path FROM recipes WHERE owner_device_id <> ?',
            [deviceId],
          );
          for (const { id, image_path } of others) {
            if (listed.has(id)) continue;
            await db.runAsync('DELETE FROM recipes WHERE id = ?', [id]);
            if (image_path) obsolete.push(image_path);
          }
        }

        await rebuildShopping();
        if ((await fingerprint(deviceId)) !== before) await touch();
        return obsolete;
      }),

    getSyncState: () => enqueue(readSync),

    exportBackup: (deviceId: string): Promise<{ backup: Backup; revision: number }> =>
      enqueue(async () => {
        const backup = await readBackup(deviceId);
        const { revision } = await readSync();
        return { backup, revision };
      }),

    /** Reste « à sauvegarder » si une écriture a eu lieu pendant l'envoi. */
    markBackedUp: (revision: number, at: number) =>
      enqueue(async () => {
        await db.runAsync(
          `UPDATE sync_state
           SET last_backup_timestamp = ?, is_dirty = CASE WHEN revision = ? THEN 0 ELSE 1 END
           WHERE id = 1`,
          [at, revision],
        );
      }),
  };
}
