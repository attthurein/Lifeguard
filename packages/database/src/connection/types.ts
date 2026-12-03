export type SqlParam = string | number | null;

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowsAffected: number;
}

/**
 * Platform-agnostic SQLite adapter implemented by:
 * - op-sqlite + SQLCipher on Android/iOS native builds
 * - node:sqlite (SQLite 3.47+) in automated Node/Vitest tests
 */
export interface DatabaseAdapter {
  execute<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): QueryResult<T>;
  executeScript(sql: string): void;
  transaction<T>(fn: () => T): T;
  close(): void;
}

export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export interface KeyProvider {
  getOrCreateDatabaseKey(): Promise<string>;
  deleteDatabaseKey(): Promise<void>;
}
