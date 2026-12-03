import { LATEST_SCHEMA_VERSION } from './migrations/definitions';

export const DATABASE_SCHEMA_VERSION = LATEST_SCHEMA_VERSION;

export const DATABASE_ENGINE_CONFIG = {
  primaryBinding: 'op-sqlite',
  encryption: 'sqlcipher',
  foreignKeysEnabled: true,
} as const;

export * from './bootstrap';
export * from './connection/migrations';
export * from './connection/types';
export * from './migrations/definitions';
export * from './repositories/asset.repository';
export * from './repositories/audit.repository';
export * from './repositories/expense.repository';
export * from './repositories/household.repository';
export * from './repositories/income.repository';
export * from './repositories/liability.repository';
export * from './repositories/profile.repository';
export * from './repositories/protection.repository';
export * from './repositories/scenario.repository';
export * from './seeds/currencies.seed';
export * from './seeds/expense-categories.seed';
