import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  computeLockoutDurationMs,
  isValidPinFormat,
  shouldAutoLock,
  verifyPinWithThrottling,
} from './appLock';
import {
  BACKUP_FORMAT_VERSION,
  BackupError,
  createEncryptedBackup,
  decryptAndVerifyBackup,
  type BackupCryptoProvider,
} from './backupCrypto';

/**
 * Real AEAD crypto provider backed by Node.js built-in crypto for CI verification
 * of backup encryption, AAD manifest binding, wrong-password rejection, and tamper detection.
 */
const nodeTestBackupCrypto: BackupCryptoProvider = {
  randomBytes(length) {
    return new Uint8Array(randomBytes(length));
  },
  async deriveKey(password, salt) {
    return new Uint8Array(scryptSync(password, salt, 32));
  },
  async encryptAead(plaintext, key, nonce, aad) {
    // Use 12-byte slice of 24-byte nonce with AES-256-GCM in Node test harness
    const cipher = createCipheriv('aes-256-gcm', key, nonce.subarray(0, 12));
    cipher.setAAD(aad);
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return {
      ciphertext: new Uint8Array(encrypted),
      authTag: new Uint8Array(authTag),
    };
  },
  async decryptAead(ciphertext, authTag, key, nonce, aad) {
    const decipher = createDecipheriv('aes-256-gcm', key, nonce.subarray(0, 12));
    decipher.setAAD(aad);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return new Uint8Array(decrypted);
  },
};

describe('Phase 6 Security: Encrypted Backup, Restore & App Lock', () => {
  it('encrypts, authenticates, and restores backup while rejecting wrong passwords & tampering', async () => {
    const originalPayload = JSON.stringify({
      household: 'Aung Family',
      emergencySavingsMinor: '300000000',
    });

    // Reject weak password (< 10 chars)
    await expect(
      createEncryptedBackup({
        payloadJson: originalPayload,
        password: 'short',
        appVersion: '0.1.0',
        crypto: nodeTestBackupCrypto,
      })
    ).rejects.toThrow(BackupError);

    const archive = await createEncryptedBackup({
      payloadJson: originalPayload,
      password: 'Correct-Horse-Backup-2026!',
      appVersion: '0.1.0',
      crypto: nodeTestBackupCrypto,
    });

    expect(archive.manifest.backupVersion).toBe(BACKUP_FORMAT_VERSION);
    expect(archive.manifest.cipher).toBe('XChaCha20-Poly1305');
    expect(archive.manifest.kdf).toBe('Argon2id');
    // Plaintext must never appear in ciphertext
    expect(archive.ciphertextBase64).not.toContain('Aung Family');

    // Valid restore succeeds
    const restored = await decryptAndVerifyBackup({
      archive,
      password: 'Correct-Horse-Backup-2026!',
      crypto: nodeTestBackupCrypto,
    });
    expect(restored.payloadJson).toBe(originalPayload);

    // Wrong password rejected
    await expect(
      decryptAndVerifyBackup({
        archive,
        password: 'Wrong-Password-2026!',
        crypto: nodeTestBackupCrypto,
      })
    ).rejects.toMatchObject({ code: 'AUTHENTICATION_FAILED' });

    // Tampered manifest (AAD) rejected
    const tamperedManifest = {
      ...archive,
      manifest: { ...archive.manifest, appVersion: '9.9.9' },
    };
    await expect(
      decryptAndVerifyBackup({
        archive: tamperedManifest,
        password: 'Correct-Horse-Backup-2026!',
        crypto: nodeTestBackupCrypto,
      })
    ).rejects.toMatchObject({ code: 'AUTHENTICATION_FAILED' });

    // Incompatible future backup version rejected
    const futureBackup = {
      ...archive,
      manifest: { ...archive.manifest, backupVersion: 99 },
    };
    await expect(
      decryptAndVerifyBackup({
        archive: futureBackup,
        password: 'Correct-Horse-Backup-2026!',
        crypto: nodeTestBackupCrypto,
      })
    ).rejects.toMatchObject({ code: 'INCOMPATIBLE_BACKUP_VERSION' });
  });

  it('enforces PIN format, exponential throttling, and auto-lock timeout', async () => {
    expect(isValidPinFormat('1234')).toBe(true);
    expect(isValidPinFormat('12')).toBe(false);
    expect(isValidPinFormat('abcd')).toBe(false);

    const hashFn = (pin: string, salt: string) => `hash:${salt}:${pin}`;
    const stored = { saltHex: 's1', hashHex: hashFn('2580', 's1') };
    let state = { failedAttempts: 0, lockedUntilMs: 0 };

    // 3 failed attempts trigger 5s lockout
    for (let i = 0; i < 3; i++) {
      const res = await verifyPinWithThrottling({
        pin: '0000',
        stored,
        state,
        hashPin: hashFn,
        nowMs: 10_000,
      });
      expect(res.ok).toBe(false);
      state = res.nextState;
    }
    expect(state.failedAttempts).toBe(3);
    expect(computeLockoutDurationMs(3)).toBe(5_000);

    // Correct PIN during active lockout is still blocked until cooldown expires
    const blocked = await verifyPinWithThrottling({
      pin: '2580',
      stored,
      state,
      hashPin: hashFn,
      nowMs: 12_000,
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.remainingLockoutMs).toBe(3_000);

    // After cooldown, correct PIN succeeds and resets failure count
    const unlocked = await verifyPinWithThrottling({
      pin: '2580',
      stored,
      state,
      hashPin: hashFn,
      nowMs: 16_000,
    });
    expect(unlocked.ok).toBe(true);
    expect(unlocked.nextState.failedAttempts).toBe(0);

    // Auto-lock check
    expect(shouldAutoLock(1_000, 60_000, 30_000)).toBe(false);
    expect(shouldAutoLock(1_000, 60_000, 61_000)).toBe(true);
  });
});
