import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createMemoryPersistenceDriver,
  initializeLocalPersistence,
  persistAppStateNow,
  persistFinancialNow,
  STORAGE_KEYS,
  stopPersistenceSubscriptions,
} from '../services/localPersistence';
import { useAppStore } from '../store/useAppStore';
import { useFinancialStore } from '../store/useFinancialStore';
import {
  assertEncryptedArchiveJson,
  downloadDriveBackup,
  listDriveBackups,
  uploadEncryptedBackupToDrive,
  type FetchLike,
} from './googleDriveBackup';
import { cleanupTempExportFiles } from './tempFileCleaner';
import {
  decryptVaultString,
  encryptVaultString,
  generateCsprngHex,
  hashPinPbkdf2,
  isEncryptedVaultEnvelope,
} from './universalCrypto';
import { exportEncryptedBackupJson, importEncryptedBackupJson } from './webBackupService';

describe('Security Hardening: At-Rest Vault Encryption, PBKDF2 PIN, Drive Backup & Cache Cleanup', () => {
  afterEach(() => {
    stopPersistenceSubscriptions();
    useFinancialStore.getState().clearAllFinancialData();
    useFinancialStore.getState().resetOnboarding();
    useAppStore.getState().disablePinLock();
  });

  it('encrypts local financial vault at rest with 256-bit DEK and rejects wrong keys', async () => {
    const dek = generateCsprngHex(32);
    const wrongDek = generateCsprngHex(32);
    const plain = JSON.stringify({ householdName: 'Secret Family', salary: '150000000' });

    const encrypted = encryptVaultString(plain, dek);
    expect(isEncryptedVaultEnvelope(encrypted)).toBe(true);
    expect(encrypted).not.toContain('Secret Family');
    expect(encrypted).not.toContain('150000000');

    expect(decryptVaultString(encrypted, dek)).toBe(plain);
    expect(() => decryptVaultString(encrypted, wrongDek)).toThrow();

    // Verify localPersistence stores encrypted vault on disk and hydrates cleanly
    const driver = createMemoryPersistenceDriver();
    useFinancialStore.getState().completeOnboarding({
      displayName: 'Daw Mya',
      countryCode: 'MM',
      householdName: 'Mya Family',
      dependentsCount: 1,
      currencyCode: 'MMK',
    });
    await persistFinancialNow(driver);

    const rawStored = await driver.readItem(STORAGE_KEYS.financial);
    expect(rawStored).toBeTruthy();
    expect(isEncryptedVaultEnvelope(rawStored!)).toBe(true);
    expect(rawStored!).not.toContain('Daw Mya');

    useFinancialStore.getState().clearAllFinancialData();
    useFinancialStore.getState().resetOnboarding();
    const res = await initializeLocalPersistence({ driver });
    expect(res.restoredFinancial).toBe(true);
    expect(useFinancialStore.getState().displayName).toBe('Daw Mya');
  });

  it('hashes PIN with PBKDF2-SHA256 + CSPRNG salt and persists lockout state across restarts', async () => {
    const salt1 = generateCsprngHex(16);
    const salt2 = generateCsprngHex(16);
    expect(salt1).toHaveLength(32);
    expect(salt1).not.toBe(salt2);

    const hash = await hashPinPbkdf2('2580', salt1);
    expect(hash).toHaveLength(64);
    expect(await hashPinPbkdf2('2580', salt1)).toBe(hash);
    expect(await hashPinPbkdf2('9999', salt1)).not.toBe(hash);

    const driver = createMemoryPersistenceDriver();
    useAppStore.getState().enablePinLock({ saltHex: salt1, hashHex: hash });
    useAppStore.getState().setPinLockState({ failedAttempts: 4, lockedUntilMs: 999_999_999 });
    await persistAppStateNow(driver);

    useAppStore.getState().disablePinLock();
    await initializeLocalPersistence({ driver });
    expect(useAppStore.getState().pinLockState).toEqual({
      failedAttempts: 4,
      lockedUntilMs: 999_999_999,
    });
  });

  it('encrypts backups with cross-platform XChaCha20-Poly1305 and enforces zero-knowledge Drive uploads', async () => {
    const payload = JSON.stringify({ household: 'Yangon Home', netWorth: '92000000' });
    const encryptedJson = await exportEncryptedBackupJson(payload, 'Strong-Backup-Pass-2026!');
    expect(encryptedJson).not.toContain('Yangon Home');

    const restored = await importEncryptedBackupJson(encryptedJson, 'Strong-Backup-Pass-2026!');
    expect(restored).toBe(payload);

    // Reject plaintext upload to Google Drive
    expect(() => assertEncryptedArchiveJson(payload)).toThrow();

    // Valid encrypted archive uploads, lists, and downloads via appDataFolder
    const mockFetch: FetchLike = vi.fn(async (url, init) => {
      if (init?.method === 'POST') {
        return {
          ok: true,
          status: 200,
          text: async () => '',
          json: async () => ({
            id: 'drive-file-1',
            name: 'lifeguard-backup-2026-12-03.lgb.json',
            modifiedTime: '2026-12-03T12:00:00Z',
          }),
        };
      }
      if (url.includes('alt=media')) {
        return {
          ok: true,
          status: 200,
          text: async () => encryptedJson,
          json: async () => ({}),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => '',
        json: async () => ({
          files: [
            {
              id: 'drive-file-1',
              name: 'lifeguard-backup-2026-12-03.lgb.json',
              modifiedTime: '2026-12-03T12:00:00Z',
            },
            { id: 'other-1', name: 'notes.txt', modifiedTime: '2026-12-01T00:00:00Z' },
          ],
        }),
      };
    });

    const uploaded = await uploadEncryptedBackupToDrive({
      accessToken: 'tok-test',
      filename: 'lifeguard-backup-2026-12-03.lgb.json',
      encryptedJson,
      fetchFn: mockFetch,
    });
    expect(uploaded.id).toBe('drive-file-1');

    const files = await listDriveBackups({ accessToken: 'tok-test', fetchFn: mockFetch });
    expect(files).toHaveLength(1);
    expect(files[0]?.name).toBe('lifeguard-backup-2026-12-03.lgb.json');

    const downloaded = await downloadDriveBackup({
      accessToken: 'tok-test',
      fileId: 'drive-file-1',
      fetchFn: mockFetch,
    });
    expect(await importEncryptedBackupJson(downloaded, 'Strong-Backup-Pass-2026!')).toBe(payload);
  });

  it('cleans up temporary exported CSV, HTML, and backup files from cache safely', async () => {
    const deleted: string[] = [];
    const removedCount = await cleanupTempExportFiles({
      listCacheFiles: async () => [
        'lifeguard-report-2026-12.csv',
        'lifeguard-statement-2026-12.html',
        'lifeguard-backup-2026-12-03.lgb.json',
        'expo-image-cache-123.png',
      ],
      deleteCacheFile: async (name) => {
        deleted.push(name);
      },
    });

    expect(removedCount).toBe(3);
    expect(deleted).toEqual([
      'lifeguard-report-2026-12.csv',
      'lifeguard-statement-2026-12.html',
      'lifeguard-backup-2026-12-03.lgb.json',
    ]);
  });
});
