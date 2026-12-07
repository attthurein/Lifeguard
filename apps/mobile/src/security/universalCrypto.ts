import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { pbkdf2Async } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha256';
import type { BackupCryptoProvider } from './backupCrypto';

export const PIN_KDF_ITERATIONS = 3_000;
export const LEGACY_PIN_KDF_ITERATIONS = 60_000;
const BACKUP_KDF_ITERATIONS = 120_000;
const VAULT_AAD = new TextEncoder().encode('lifeguard-local-vault-v1');

export interface EncryptedVaultEnvelope {
  v: 1;
  alg: 'XChaCha20-Poly1305';
  nonceBase64: string;
  ciphertextBase64: string;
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

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  if (clean.length % 2 !== 0) {
    throw new Error('Invalid hex string length');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Cross-platform CSPRNG bytes generator (Web, Node 20+, React Native Hermes).
 */
export function generateCsprngBytes(length: number): Uint8Array {
  const g = globalThis as unknown as {
    crypto?: { getRandomValues?: (arr: Uint8Array) => Uint8Array };
  };
  if (g.crypto?.getRandomValues) {
    const out = new Uint8Array(length);
    g.crypto.getRandomValues(out);
    return out;
  }

  // React Native (Android / iOS Hermes) native CSPRNG fallback via expo-crypto
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const expoCrypto = require('expo-crypto') as {
      getRandomBytes?: (byteCount: number) => Uint8Array;
    };
    if (typeof expoCrypto.getRandomBytes === 'function') {
      return new Uint8Array(expoCrypto.getRandomBytes(length));
    }
  } catch {
    // Fall through to explicit error below
  }

  throw new Error('CSPRNG (crypto.getRandomValues / expo-crypto) is unavailable in this runtime.');
}

export function generateCsprngHex(byteLength = 16): string {
  return bytesToHex(generateCsprngBytes(byteLength));
}

/**
 * Cryptographic PIN hashing using PBKDF2-HMAC-SHA256 (3,000 iterations by default,
 * tuned for sub-second response on Android/iOS Hermes alongside Keystore storage
 * and exponential lockout throttling; accepts explicit iterations for legacy 60k verification).
 */
export async function hashPinPbkdf2(
  pin: string,
  saltHex: string,
  iterations = PIN_KDF_ITERATIONS
): Promise<string> {
  const derived = await pbkdf2Async(sha256, pin, saltHex, {
    c: iterations,
    dkLen: 32,
    asyncTick: 25,
  });
  return bytesToHex(derived);
}

/**
 * Cross-platform BackupCryptoProvider using audited pure-TS XChaCha20-Poly1305 AEAD
 * and PBKDF2-HMAC-SHA256 (works on Android Hermes, iOS Hermes, Web, and Node).
 */
export const universalBackupCryptoProvider: BackupCryptoProvider = {
  randomBytes(length: number): Uint8Array {
    return generateCsprngBytes(length);
  },
  async deriveKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
    return pbkdf2Async(sha256, password, salt, {
      c: BACKUP_KDF_ITERATIONS,
      dkLen: 32,
    });
  },
  async encryptAead(plaintext, key, nonce, aad) {
    const cipher = xchacha20poly1305(key, nonce, aad);
    const sealed = cipher.encrypt(plaintext);
    const tagStart = sealed.length - 16;
    return {
      ciphertext: sealed.subarray(0, tagStart),
      authTag: sealed.subarray(tagStart),
    };
  },
  async decryptAead(ciphertext, authTag, key, nonce, aad) {
    const combined = new Uint8Array(ciphertext.length + authTag.length);
    combined.set(ciphertext, 0);
    combined.set(authTag, ciphertext.length);
    const cipher = xchacha20poly1305(key, nonce, aad);
    return cipher.decrypt(combined);
  },
};

export function isEncryptedVaultEnvelope(raw: string): boolean {
  try {
    const parsed = JSON.parse(raw) as Partial<EncryptedVaultEnvelope>;
    return (
      parsed.v === 1 &&
      parsed.alg === 'XChaCha20-Poly1305' &&
      typeof parsed.nonceBase64 === 'string' &&
      typeof parsed.ciphertextBase64 === 'string'
    );
  } catch {
    return false;
  }
}

/**
 * Encrypts the local financial vault JSON at rest using the 256-bit DEK from Keystore/Keychain.
 */
export function encryptVaultString(plaintextJson: string, dekHex: string): string {
  const key = hexToBytes(dekHex);
  if (key.length !== 32) {
    throw new Error('Vault DEK must be 32 bytes (256-bit).');
  }
  const nonce = generateCsprngBytes(24);
  const cipher = xchacha20poly1305(key, nonce, VAULT_AAD);
  const sealed = cipher.encrypt(new TextEncoder().encode(plaintextJson));
  const envelope: EncryptedVaultEnvelope = {
    v: 1,
    alg: 'XChaCha20-Poly1305',
    nonceBase64: bytesToBase64(nonce),
    ciphertextBase64: bytesToBase64(sealed),
  };
  return JSON.stringify(envelope);
}

/**
 * Decrypts and authenticates an at-rest encrypted local financial vault JSON envelope.
 */
export function decryptVaultString(envelopeJson: string, dekHex: string): string {
  const key = hexToBytes(dekHex);
  if (key.length !== 32) {
    throw new Error('Vault DEK must be 32 bytes (256-bit).');
  }
  const parsed = JSON.parse(envelopeJson) as EncryptedVaultEnvelope;
  if (parsed.v !== 1 || parsed.alg !== 'XChaCha20-Poly1305') {
    throw new Error('Unsupported encrypted vault envelope format.');
  }
  const nonce = base64ToBytes(parsed.nonceBase64);
  const sealed = base64ToBytes(parsed.ciphertextBase64);
  const cipher = xchacha20poly1305(key, nonce, VAULT_AAD);
  const plainBytes = cipher.decrypt(sealed);
  return new TextDecoder().decode(plainBytes);
}
