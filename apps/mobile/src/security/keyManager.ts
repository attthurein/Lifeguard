import type { KeyProvider } from '@lifeguard/database';

export const DATABASE_DEK_STORAGE_KEY = 'lifeguard.db.dek.v1' as const;
export const DATABASE_DEK_BYTE_LENGTH = 32 as const; // 256-bit DEK

export interface SecureStoragePort {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export type RandomBytesGenerator = (byteLength: number) => Promise<Uint8Array> | Uint8Array;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Platform-backed Data Encryption Key (DEK) manager.
 * - Generates a 256-bit CSPRNG DEK on first launch.
 * - Stores the DEK only in Android Keystore / iOS Keychain (via SecureStoragePort).
 * - Never derives the DEK from a short PIN, never uses AsyncStorage, and never logs keys.
 */
export class SecureKeyManager implements KeyProvider {
  constructor(
    private readonly secureStorage: SecureStoragePort,
    private readonly generateRandomBytes: RandomBytesGenerator
  ) {}

  async getOrCreateDatabaseKey(): Promise<string> {
    const existing = await this.secureStorage.getItemAsync(DATABASE_DEK_STORAGE_KEY);
    if (existing) {
      if (existing.length !== DATABASE_DEK_BYTE_LENGTH * 2) {
        throw new Error('Stored database encryption key is malformed');
      }
      return existing;
    }

    const bytes = await this.generateRandomBytes(DATABASE_DEK_BYTE_LENGTH);
    if (bytes.length !== DATABASE_DEK_BYTE_LENGTH) {
      throw new Error('CSPRNG returned unexpected DEK byte length');
    }

    const hexKey = toHex(bytes);
    await this.secureStorage.setItemAsync(DATABASE_DEK_STORAGE_KEY, hexKey);
    return hexKey;
  }

  async deleteDatabaseKey(): Promise<void> {
    await this.secureStorage.deleteItemAsync(DATABASE_DEK_STORAGE_KEY);
  }
}
