import { INGREDIENT_CATALOG } from '../domain/ingredientCatalog.ts';
import type { Db } from './db.ts';

// Une entrée par version publiée. Tant que la v1 n'est pas en production, la compléter.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE recipes (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    default_servings INTEGER NOT NULL,
    instructions TEXT NOT NULL,
    image_path TEXT,
    tags TEXT NOT NULL,
    duration_minutes INTEGER,
    owner_device_id TEXT NOT NULL,
    owner_pin_hash TEXT NOT NULL,
    last_modified INTEGER NOT NULL
  );
  CREATE TABLE ingredients (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL
  );
  CREATE TABLE recipe_ingredients (
    recipe_id TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    ingredient_id TEXT NOT NULL REFERENCES ingredients(id),
    quantity REAL,
    unit TEXT NOT NULL,
    position INTEGER NOT NULL
  );
  CREATE TABLE meal_plan (
    id TEXT PRIMARY KEY NOT NULL,
    recipe_id TEXT NOT NULL UNIQUE REFERENCES recipes(id) ON DELETE CASCADE,
    selected_servings INTEGER NOT NULL,
    last_modified INTEGER NOT NULL
  );
  CREATE TABLE shopping_list (
    id TEXT PRIMARY KEY NOT NULL,
    ingredient_id TEXT REFERENCES ingredients(id),
    custom_name TEXT,
    category TEXT NOT NULL,
    total_quantity REAL,
    unit TEXT NOT NULL,
    is_checked INTEGER NOT NULL,
    last_modified INTEGER NOT NULL
  );
  CREATE TABLE sync_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    is_dirty INTEGER NOT NULL DEFAULT 0,
    last_backup_timestamp INTEGER,
    revision INTEGER NOT NULL DEFAULT 0
  );
  INSERT INTO sync_state (id) VALUES (1);
  `,
];

export async function migrate(db: Db): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  for (let version = row?.user_version ?? 0; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]!);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
  await db.withTransactionAsync(async () => {
    for (const { id, name, category } of INGREDIENT_CATALOG) {
      await db.runAsync('INSERT OR IGNORE INTO ingredients (id, name, category) VALUES (?, ?, ?)', [
        id,
        name,
        category,
      ]);
    }
  });
}
