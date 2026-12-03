import { DatabaseSync } from 'node:sqlite';
import type { DatabaseAdapter, QueryResult, SqlParam } from './types';

/**
 * Node.js SQLite adapter (Node 22+ built-in node:sqlite) for automated
 * migration, constraint, and repository integration tests.
 */
export class NodeSqliteAdapter implements DatabaseAdapter {
  private readonly db: DatabaseSync;
  private inTransaction = false;

  constructor(filename = ':memory:') {
    this.db = new DatabaseSync(filename);
    this.db.exec('PRAGMA foreign_keys = ON;');
  }

  execute<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): QueryResult<T> {
    const stmt = this.db.prepare(sql);
    const trimmed = sql.trim().toUpperCase();
    const returnsRows =
      trimmed.startsWith('SELECT') ||
      trimmed.startsWith('PRAGMA') ||
      trimmed.includes('RETURNING');

    if (returnsRows) {
      const rows = stmt.all(...params) as T[];
      return { rows, rowsAffected: rows.length };
    }

    const info = stmt.run(...params);
    return { rows: [], rowsAffected: Number(info.changes ?? 0) };
  }

  executeScript(sql: string): void {
    this.db.exec(sql);
  }

  transaction<T>(fn: () => T): T {
    if (this.inTransaction) {
      return fn();
    }
    this.inTransaction = true;
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      this.db.exec('COMMIT;');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK;');
      throw error;
    } finally {
      this.inTransaction = false;
    }
  }

  close(): void {
    this.db.close();
  }
}
