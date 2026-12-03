import type { DatabaseAdapter, Migration } from './types';

export interface MigrationRunResult {
  appliedVersions: number[];
  currentVersion: number;
}

const CREATE_MIGRATIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);
`;

export function runMigrations(
  db: DatabaseAdapter,
  migrations: readonly Migration[]
): MigrationRunResult {
  db.executeScript('PRAGMA foreign_keys = ON;');
  db.executeScript(CREATE_MIGRATIONS_TABLE_SQL);

  const existing = db.execute<{ version: number }>(
    'SELECT version FROM schema_migrations ORDER BY version ASC'
  );
  const appliedSet = new Set(existing.rows.map((r) => r.version));

  const sorted = [...migrations].sort((a, b) => a.version - b.version);
  const appliedVersions: number[] = [];

  for (const migration of sorted) {
    if (appliedSet.has(migration.version)) {
      continue;
    }

    db.transaction(() => {
      db.executeScript(migration.sql);
      db.execute(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        [migration.version, migration.name, new Date().toISOString()]
      );
    });

    appliedVersions.push(migration.version);
  }

  const latest = db.execute<{ version: number }>(
    'SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations'
  );

  return {
    appliedVersions,
    currentVersion: latest.rows[0]?.version ?? 0,
  };
}
