import { describe, expect, it } from 'vitest';
import { bootstrapDatabase } from '../bootstrap';
import { runMigrations } from '../connection/migrations';
import { NodeSqliteAdapter } from '../connection/nodeSqliteAdapter';
import { CORE_MIGRATIONS, LATEST_SCHEMA_VERSION } from '../migrations/definitions';

const EXPECTED_TABLES = [
  'app_settings',
  'user_profiles',
  'currencies',
  'exchange_rates',
  'households',
  'household_members',
  'income_sources',
  'income_transactions',
  'expense_categories',
  'recurring_rules',
  'expenses',
  'assets',
  'liabilities',
  'emergency_fund_settings',
  'insurance_policies',
  'financial_scenarios',
  'scenario_results',
  'audit_logs',
];

describe('database migrations and seeds', () => {
  it('applies all migrations idempotently and seeds currencies & categories', () => {
    const db = new NodeSqliteAdapter(':memory:');
    try {
      const first = bootstrapDatabase(db);
      expect(first.currentVersion).toBe(LATEST_SCHEMA_VERSION);
      expect(first.appliedVersions.length).toBe(CORE_MIGRATIONS.length);

      // Re-running must be a safe no-op
      const second = bootstrapDatabase(db);
      expect(second.appliedVersions).toEqual([]);
      expect(second.currentVersion).toBe(LATEST_SCHEMA_VERSION);

      const tables = db
        .execute<{ name: string }>(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
        )
        .rows.map((r) => r.name);

      for (const expected of EXPECTED_TABLES) {
        expect(tables).toContain(expected);
      }

      const mmk = db.execute<{
        minor_unit_exponent: number;
        default_display_decimals: number;
      }>("SELECT minor_unit_exponent, default_display_decimals FROM currencies WHERE code = 'MMK'");
      expect(mmk.rows[0]).toEqual({
        minor_unit_exponent: 2,
        default_display_decimals: 0,
      });

      const categories = db.execute<{ count: number }>(
        'SELECT COUNT(*) AS count FROM expense_categories WHERE is_system = 1'
      );
      expect(categories.rows[0]?.count).toBe(11);
    } finally {
      db.close();
    }
  });

  it('rolls back a failing migration without corrupting schema_migrations', () => {
    const db = new NodeSqliteAdapter(':memory:');
    try {
      bootstrapDatabase(db);
      const badMigration = [
        ...CORE_MIGRATIONS,
        {
          version: LATEST_SCHEMA_VERSION + 1,
          name: '9999_broken',
          sql: 'CREATE TABLE tmp_ok (id TEXT PRIMARY KEY); INVALID SQL SYNTAX HERE;',
        },
      ];

      expect(() => runMigrations(db, badMigration)).toThrow();

      const latest = db.execute<{ v: number }>('SELECT MAX(version) AS v FROM schema_migrations');
      expect(latest.rows[0]?.v).toBe(LATEST_SCHEMA_VERSION);

      const tmpTable = db.execute<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'tmp_ok'"
      );
      expect(tmpTable.rows).toHaveLength(0);
    } finally {
      db.close();
    }
  });
});
