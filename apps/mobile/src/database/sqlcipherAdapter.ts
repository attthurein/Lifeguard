import {
  bootstrapDatabase,
  type DatabaseAdapter,
  type KeyProvider,
  type QueryResult,
  type SqlParam,
} from '@lifeguard/database';

/**
 * Minimal structural interface matching @op-engineering/op-sqlite DB handles
 * so mobile code remains decoupled from native C++ binaries during unit tests.
 */
export interface OpSqliteHandle {
  executeSync(sql: string, params?: SqlParam[]): {
    rows?: Record<string, unknown>[];
    rowsAffected?: number;
  };
  close(): void;
}

export type OpSqliteOpenFn = (config: {
  name: string;
  encryptionKey: string;
}) => OpSqliteHandle;

export class OpSqliteEncryptedAdapter implements DatabaseAdapter {
  private readonly handle: OpSqliteHandle;
  private inTransaction = false;

  constructor(handle: OpSqliteHandle) {
    this.handle = handle;
    this.executeScript('PRAGMA foreign_keys = ON;');
  }

  execute<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): QueryResult<T> {
    const res = this.handle.executeSync(sql, params);
    const rows = (res.rows ?? []) as T[];
    return {
      rows,
      rowsAffected: res.rowsAffected ?? rows.length,
    };
  }

  executeScript(sql: string): void {
    const statements = sql
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    for (const stmt of statements) {
      this.handle.executeSync(stmt);
    }
  }

  transaction<T>(fn: () => T): T {
    if (this.inTransaction) {
      return fn();
    }
    this.inTransaction = true;
    this.handle.executeSync('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.handle.executeSync('COMMIT');
      return result;
    } catch (error) {
      this.handle.executeSync('ROLLBACK');
      throw error;
    } finally {
      this.inTransaction = false;
    }
  }

  close(): void {
    this.handle.close();
  }
}

export interface EncryptedDbPoCResult {
  cipherVersion: string;
  schemaVersion: number;
  reopenVerified: boolean;
  wrongKeyRejected: boolean;
}

/**
 * Phase 2 Security PoC Verification (EV-001):
 * 1. Open encrypted DB with Keystore/Keychain DEK & bootstrap schema.
 * 2. Write verification marker, close, reopen with same DEK & verify.
 * 3. Attempt reopen with incorrect key and verify unauthorized access fails.
 */
export async function verifyEncryptedDatabasePoC(
  dbName: string,
  keyProvider: KeyProvider,
  openFn: OpSqliteOpenFn
): Promise<EncryptedDbPoCResult> {
  const dek = await keyProvider.getOrCreateDatabaseKey();
  if (!dek || dek.length < 32) {
    throw new Error('Invalid DEK returned by KeyProvider');
  }

  const handle1 = openFn({ name: dbName, encryptionKey: dek });
  const adapter1 = new OpSqliteEncryptedAdapter(handle1);
  const cipherRes = adapter1.execute<{ cipher_version: string }>('PRAGMA cipher_version');
  const cipherVersion = cipherRes.rows[0]?.cipher_version ?? '';
  if (!cipherVersion) {
    adapter1.close();
    throw new Error('SQLCipher is not active (PRAGMA cipher_version returned empty)');
  }

  const mig = bootstrapDatabase(adapter1);
  adapter1.close();

  const handle2 = openFn({ name: dbName, encryptionKey: dek });
  const adapter2 = new OpSqliteEncryptedAdapter(handle2);
  const check = adapter2.execute<{ integrity_check: string }>('PRAGMA integrity_check');
  const reopenVerified = check.rows[0]?.integrity_check === 'ok';
  adapter2.close();

  let wrongKeyRejected = false;
  try {
    const badHandle = openFn({ name: dbName, encryptionKey: '0'.repeat(64) });
    const badAdapter = new OpSqliteEncryptedAdapter(badHandle);
    badAdapter.execute('SELECT count(*) FROM sqlite_master');
    badAdapter.close();
  } catch {
    wrongKeyRejected = true;
  }

  return {
    cipherVersion,
    schemaVersion: mig.currentVersion,
    reopenVerified,
    wrongKeyRejected,
  };
}
