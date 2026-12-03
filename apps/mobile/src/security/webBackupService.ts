import {
  createEncryptedBackup,
  decryptAndVerifyBackup,
  type BackupCryptoProvider,
  type EncryptedBackupArchive,
} from './backupCrypto';
import { universalBackupCryptoProvider } from './universalCrypto';

interface WebSubtleLike {
  importKey(...args: unknown[]): Promise<unknown>;
  deriveBits(...args: unknown[]): Promise<ArrayBuffer>;
  encrypt(...args: unknown[]): Promise<ArrayBuffer>;
  decrypt(...args: unknown[]): Promise<ArrayBuffer>;
}

interface WebCryptoLike {
  getRandomValues(array: Uint8Array): Uint8Array;
  subtle?: WebSubtleLike;
}

function getWebCrypto(): WebCryptoLike {
  const c = (globalThis as unknown as { crypto?: WebCryptoLike }).crypto;
  if (!c) {
    throw new Error('WebCrypto API is unavailable in this environment');
  }
  return c;
}

function getSubtleCrypto(): WebSubtleLike {
  const subtle = getWebCrypto().subtle;
  if (!subtle) {
    throw new Error('WebCrypto subtle API is unavailable in this environment');
  }
  return subtle;
}

export const webBackupCryptoProvider: BackupCryptoProvider = {
  randomBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    getWebCrypto().getRandomValues(out);
    return out;
  },
  async deriveKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
    const subtle = getSubtleCrypto();
    const enc = new TextEncoder();
    const baseKey = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
      'deriveBits',
    ]);
    const saltBuf = new Uint8Array(salt).buffer;
    const bits = await subtle.deriveBits(
      { name: 'PBKDF2', salt: saltBuf, iterations: 150_000, hash: 'SHA-256' },
      baseKey,
      256
    );
    return new Uint8Array(bits);
  },
  async encryptAead(plaintext, key, nonce, aad) {
    const subtle = getSubtleCrypto();
    const cryptoKey = await subtle.importKey(
      'raw',
      new Uint8Array(key).buffer,
      { name: 'AES-GCM' },
      false,
      ['encrypt']
    );
    const iv = new Uint8Array(nonce.subarray(0, 12)).buffer;
    const encrypted = new Uint8Array(
      await subtle.encrypt(
        {
          name: 'AES-GCM',
          iv,
          additionalData: new Uint8Array(aad).buffer,
          tagLength: 128,
        },
        cryptoKey,
        new Uint8Array(plaintext).buffer
      )
    );
    const tagStart = encrypted.length - 16;
    return {
      ciphertext: encrypted.subarray(0, tagStart),
      authTag: encrypted.subarray(tagStart),
    };
  },
  async decryptAead(ciphertext, authTag, key, nonce, aad) {
    const subtle = getSubtleCrypto();
    const cryptoKey = await subtle.importKey(
      'raw',
      new Uint8Array(key).buffer,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );
    const combined = new Uint8Array(ciphertext.length + authTag.length);
    combined.set(ciphertext, 0);
    combined.set(authTag, ciphertext.length);
    const decrypted = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: new Uint8Array(nonce.subarray(0, 12)).buffer,
        additionalData: new Uint8Array(aad).buffer,
        tagLength: 128,
      },
      cryptoKey,
      combined.buffer
    );
    return new Uint8Array(decrypted);
  },
};

export async function exportEncryptedBackupJson(
  payloadJson: string,
  password: string
): Promise<string> {
  const archive = await createEncryptedBackup({
    payloadJson,
    password,
    appVersion: '0.1.0',
    crypto: universalBackupCryptoProvider,
  });
  return JSON.stringify(archive, null, 2);
}

export async function importEncryptedBackupJson(
  archiveJson: string,
  password: string
): Promise<string> {
  const parsed = JSON.parse(archiveJson) as EncryptedBackupArchive;
  try {
    const { payloadJson } = await decryptAndVerifyBackup({
      archive: parsed,
      password,
      crypto: universalBackupCryptoProvider,
    });
    return payloadJson;
  } catch (primaryErr) {
    // Backward-compatible fallback for backups created with earlier WebCrypto AES-GCM provider
    if (
      typeof (globalThis as unknown as { crypto?: { subtle?: unknown } }).crypto?.subtle !==
      'undefined'
    ) {
      try {
        const { payloadJson } = await decryptAndVerifyBackup({
          archive: parsed,
          password,
          crypto: webBackupCryptoProvider,
        });
        return payloadJson;
      } catch {
        throw primaryErr;
      }
    }
    throw primaryErr;
  }
}

/**
 * Triggers a browser file download when running on web; returns true if downloaded.
 */
export function triggerWebBackupDownload(content: string, filename: string): boolean {
  const g = globalThis as unknown as {
    document?: {
      createElement(tag: string): {
        href: string;
        download: string;
        click(): void;
      };
      body: {
        appendChild(el: unknown): void;
        removeChild(el: unknown): void;
      };
    };
    Blob?: new (parts: string[], options?: { type: string }) => unknown;
    URL?: {
      createObjectURL(blob: unknown): string;
      revokeObjectURL(url: string): void;
    };
  };

  if (!g.document || !g.Blob || !g.URL) {
    return false;
  }
  const blob = new g.Blob([content], { type: 'application/json' });
  const url = g.URL.createObjectURL(blob);
  const a = g.document.createElement('a');
  a.href = url;
  a.download = filename;
  g.document.body.appendChild(a);
  a.click();
  g.document.body.removeChild(a);
  g.URL.revokeObjectURL(url);
  return true;
}

/**
 * Opens a browser file picker for .lgb.json / .json backup files and reads the file as UTF-8 text.
 * Returns null if cancelled or unavailable in the current runtime.
 */
export function pickWebBackupFile(): Promise<{ name: string; content: string } | null> {
  const g = globalThis as unknown as {
    document?: {
      createElement(tag: string): {
        type: string;
        accept: string;
        style: { display: string };
        files?: ArrayLike<{ name: string; text(): Promise<string> }>;
        onchange: (() => void) | null;
        oncancel?: (() => void) | null;
        click(): void;
      };
      body: {
        appendChild(el: unknown): void;
        removeChild(el: unknown): void;
      };
    };
  };

  if (!g.document) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const input = g.document!.createElement('input');
    input.type = 'file';
    input.accept = '.json,.lgb.json,application/json';
    input.style.display = 'none';

    let settled = false;
    const finish = (result: { name: string; content: string } | null) => {
      if (settled) return;
      settled = true;
      try {
        g.document!.body.removeChild(input);
      } catch {
        // ignore if already removed
      }
      resolve(result);
    };

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      file
        .text()
        .then((content) => finish({ name: file.name, content }))
        .catch(() => finish(null));
    };

    input.oncancel = () => finish(null);

    g.document!.body.appendChild(input);
    input.click();
  });
}
