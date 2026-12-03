import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { NodeSqliteAdapter } from '../../../../packages/database/src/connection/nodeSqliteAdapter';
import {
  verifyEncryptedDatabasePoC,
  type OpSqliteHandle,
} from '../database/sqlcipherAdapter';
import {
  DATABASE_DEK_BYTE_LENGTH,
  SecureKeyManager,
  type SecureStoragePort,
} from './keyManager';
import { sanitizeLogPayload } from './logSanitizer';

function createInMemorySecureStorage(): SecureStoragePort {
  const store = new Map<string, string>();
  return {
    async getItemAsync(key) {
      return store.get(key) ?? null;
    },
    async setItemAsync(key, value) {
      store.set(key, value);
    },
    async deleteItemAsync(key) {
      store.delete(key);
    },
  };
}

describe('Phase 2 mobile security foundation', () => {
  it('generates, persists, and deletes a 256-bit DEK via SecureKeyManager', async () => {
    const storage = createInMemorySecureStorage();
    const km = new SecureKeyManager(storage, (len) => new Uint8Array(randomBytes(len)));

    const key1 = await km.getOrCreateDatabaseKey();
    const key2 = await km.getOrCreateDatabaseKey();
    expect(key1).toHaveLength(DATABASE_DEK_BYTE_LENGTH * 2);
    expect(key1).toBe(key2);

    await km.deleteDatabaseKey();
    const key3 = await km.getOrCreateDatabaseKey();
    expect(key3).not.toBe(key1);
  });

  it('redacts financial values, keys, PINs, and passwords in operational logs', () => {
    const sanitized = sanitizeLogPayload({
      event: 'DATABASE_MIGRATION_FAILED',
      version: 4,
      salary: 5000000,
      amountMinor: 150000000,
      encryptionKey: 'deadbeef',
      pin: '1234',
      backupPassword: 'secret',
    });

    expect(sanitized.event).toBe('DATABASE_MIGRATION_FAILED');
    expect(sanitized.version).toBe(4);
    expect(sanitized.salary).toBe('[REDACTED]');
    expect(sanitized.amountMinor).toBe('[REDACTED]');
    expect(sanitized.encryptionKey).toBe('[REDACTED]');
    expect(sanitized.pin).toBe('[REDACTED]');
    expect(sanitized.backupPassword).toBe('[REDACTED]');
  });

  it('verifies SQLCipher PoC contract: cipher active, reopen intact, wrong key rejected', async () => {
    const storage = createInMemorySecureStorage();
    const km = new SecureKeyManager(storage, (len) => new Uint8Array(randomBytes(len)));

    // Simulate a SQLCipher-protected DB backed by real SQLite 3.47
    let boundKey: string | null = null;
    const underlying = new NodeSqliteAdapter(':memory:');

    const openMock = ({ encryptionKey }: { name: string; encryptionKey: string }): OpSqliteHandle => {
      if (boundKey === null) {
        boundKey = encryptionKey;
      }
      const keyMatches = boundKey === encryptionKey;

      return {
        executeSync(sql, params = []) {
          if (!keyMatches) {
            throw new Error('SQLITE_NOTADB: file is not a database (wrong key)');
          }
          if (sql.trim().toUpperCase() === 'PRAGMA CIPHER_VERSION') {
            return { rows: [{ cipher_version: '4.6.1 community' }], rowsAffected: 1 };
          }
          const res = underlying.execute(sql, params);
          return { rows: res.rows, rowsAffected: res.rowsAffected };
        },
        close() {
          // keep underlying in-memory DB alive for reopen simulation
        },
      };
    };

    try {
      const poc = await verifyEncryptedDatabasePoC('lifeguard.db', km, openMock);
      expect(poc.cipherVersion).toBe('4.6.1 community');
      expect(poc.schemaVersion).toBe(9);
      expect(poc.reopenVerified).toBe(true);
      expect(poc.wrongKeyRejected).toBe(true);
    } finally {
      underlying.close();
    }
  });
});
