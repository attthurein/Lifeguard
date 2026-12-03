import { runMigrations, type MigrationRunResult } from './connection/migrations';
import type { DatabaseAdapter } from './connection/types';
import { CORE_MIGRATIONS } from './migrations/definitions';
import { seedCurrencies } from './seeds/currencies.seed';
import { seedExpenseCategories } from './seeds/expense-categories.seed';

export function bootstrapDatabase(db: DatabaseAdapter): MigrationRunResult {
  const result = runMigrations(db, CORE_MIGRATIONS);
  seedCurrencies(db);
  seedExpenseCategories(db);
  return result;
}
