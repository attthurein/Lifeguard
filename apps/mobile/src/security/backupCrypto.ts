import { DATABASE_SCHEMA_VERSION } from '@lifeguard/database';

export const BACKUP_FORMAT_VERSION = 1 as const;
export const MIN_BACKUP_PASSWORD_LENGTH = 10 as const;

export interface BackupManifest {
  app: 'Lifeguard Finance';
  backupVersion: number;
  databaseSchemaVersion: number;
  appVersion: string;
  createdAt: string;
  cipher: 'XChaCha20-Poly1305';
  kdf: 'Argon2id';
  kdfParams: {
    opsLimit: number;
    memLimitKiB: number;
  };
  saltBase64: string;
  nonceBase64: string;
}

export interface EncryptedBackupArchive {
  manifest: BackupManifest;
  ciphertextBase64: string;
  authTagBase64: string;
}

export interface BackupCryptoProvider {
  randomBytes(length: number): Uint8Array;
  deriveKey(
    password: string,
    salt: Uint8Array,
    params: BackupManifest['kdfParams']
  ): Promise<Uint8Array>;
  encryptAead(
    plaintext: Uint8Array,
    key: Uint8Array,
    nonce: Uint8Array,
    aad: Uint8Array
  ): Promise<{ ciphertext: Uint8Array; authTag: Uint8Array }>;
  decryptAead(
    ciphertext: Uint8Array,
    authTag: Uint8Array,
    key: Uint8Array,
    nonce: Uint8Array,
    aad: Uint8Array
  ): Promise<Uint8Array>;
}

export class BackupError extends Error {
  constructor(
    public readonly code:
      | 'WEAK_PASSWORD'
      | 'INVALID_FORMAT'
      | 'INCOMPATIBLE_BACKUP_VERSION'
      | 'INCOMPATIBLE_SCHEMA_VERSION'
      | 'AUTHENTICATION_FAILED'
      | 'CORRUPTED_PAYLOAD',
    message: string
  ) {
    super(message);
    this.name = 'BackupError';
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function utf8ToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

export function validateBackupPassword(password: string): void {
  if (password.length < MIN_BACKUP_PASSWORD_LENGTH) {
    throw new BackupError(
      'WEAK_PASSWORD',
      `Backup password must be at least ${MIN_BACKUP_PASSWORD_LENGTH} characters.`
    );
  }
}

export async function createEncryptedBackup(params: {
  payloadJson: string;
  password: string;
  appVersion: string;
  crypto: BackupCryptoProvider;
}): Promise<EncryptedBackupArchive> {
  validateBackupPassword(params.password);

  const salt = params.crypto.randomBytes(16);
  const nonce = params.crypto.randomBytes(24);
  const kdfParams = { opsLimit: 3, memLimitKiB: 65536 };

  const manifest: BackupManifest = {
    app: 'Lifeguard Finance',
    backupVersion: BACKUP_FORMAT_VERSION,
    databaseSchemaVersion: DATABASE_SCHEMA_VERSION,
    appVersion: params.appVersion,
    createdAt: new Date().toISOString(),
    cipher: 'XChaCha20-Poly1305',
    kdf: 'Argon2id',
    kdfParams,
    saltBase64: bytesToBase64(salt),
    nonceBase64: bytesToBase64(nonce),
  };

  const key = await params.crypto.deriveKey(params.password, salt, kdfParams);
  const aad = utf8ToBytes(JSON.stringify(manifest));
  const plaintext = utf8ToBytes(params.payloadJson);
  const { ciphertext, authTag } = await params.crypto.encryptAead(plaintext, key, nonce, aad);

  return {
    manifest,
    ciphertextBase64: bytesToBase64(ciphertext),
    authTagBase64: bytesToBase64(authTag),
  };
}

/**
 * Validates manifest, version compatibility, AEAD authentication tag, and JSON integrity
 * BEFORE returning decrypted data. Caller must only replace local state after this succeeds.
 */
export async function decryptAndVerifyBackup(params: {
  archive: EncryptedBackupArchive;
  password: string;
  crypto: BackupCryptoProvider;
}): Promise<{ manifest: BackupManifest; payloadJson: string }> {
  const { archive, password, crypto } = params;

  if (!archive || typeof archive !== 'object' || !archive.manifest) {
    throw new BackupError('INVALID_FORMAT', 'Backup file format is invalid.');
  }

  const { manifest } = archive;
  if (manifest.app !== 'Lifeguard Finance') {
    throw new BackupError('INVALID_FORMAT', 'File is not a Lifeguard Finance backup.');
  }
  if (manifest.backupVersion > BACKUP_FORMAT_VERSION) {
    throw new BackupError(
      'INCOMPATIBLE_BACKUP_VERSION',
      `Backup version ${manifest.backupVersion} is newer than supported version ${BACKUP_FORMAT_VERSION}.`
    );
  }
  if (manifest.databaseSchemaVersion > DATABASE_SCHEMA_VERSION) {
    throw new BackupError(
      'INCOMPATIBLE_SCHEMA_VERSION',
      `Backup schema version ${manifest.databaseSchemaVersion} is incompatible with current schema ${DATABASE_SCHEMA_VERSION}.`
    );
  }

  const salt = base64ToBytes(manifest.saltBase64);
  const nonce = base64ToBytes(manifest.nonceBase64);
  const ciphertext = base64ToBytes(archive.ciphertextBase64);
  const authTag = base64ToBytes(archive.authTagBase64);
  const aad = utf8ToBytes(JSON.stringify(manifest));

  const key = await crypto.deriveKey(password, salt, manifest.kdfParams);

  let plaintext: Uint8Array;
  try {
    plaintext = await crypto.decryptAead(ciphertext, authTag, key, nonce, aad);
  } catch {
    throw new BackupError(
      'AUTHENTICATION_FAILED',
      'Incorrect backup password or backup file has been modified.'
    );
  }

  const payloadJson = bytesToUtf8(plaintext);
  try {
    JSON.parse(payloadJson);
  } catch {
    throw new BackupError('CORRUPTED_PAYLOAD', 'Decrypted backup payload is corrupted.');
  }

  return { manifest, payloadJson };
}
