# Lifeguard Finance — Security & Privacy Architecture

Lifeguard Finance is engineered as a **Local-First, Privacy-First** personal finance application.

---

## 1. Local Storage & Database Encryption

- **No Mandatory Cloud Account:** All financial records remain on the user's device.
- **SQLCipher Integration (`apps/mobile/src/database/sqlcipherAdapter.ts`):** Prepared for encrypted native SQLite storage via `op-sqlite` (with `expo-sqlite` fallback).
- **Hardware Key Management (`apps/mobile/src/security/keyManager.ts`):** Database encryption keys are never stored in `AsyncStorage` or `app_settings`.

---

## 2. App Lock & Privacy Controls

- **PIN Lock (`apps/mobile/src/security/appLock.ts`, `AppLockGate.tsx`):**
  - Supports `4–8` digit user PINs validated via `isValidPinFormat()`.
  - PINs are never stored in plaintext; stored as salted hashes (`pinSaltHex`, `pinHashHex`).
  - Brute-force protection with progressive lockout throttling after repeated failed attempts.
  - Biometric authentication is treated strictly as an access control gate, never a replacement for database encryption.
- **Amount Privacy Masking:** One-tap global toggle (`Hide Financial Amounts`) replaces all rendered monetary values with `••••••`.

---

## 3. Encrypted Local Backup & Restore

- **Authenticated Encryption (`apps/mobile/src/security/backupCrypto.ts`, `webBackupService.ts`):**
  - Backup archives (`.lgb.json`) carry a structured manifest, salt, nonce, ciphertext, and authentication tag.
  - Enforces a minimum 10-character backup password.
  - Uses authenticated encryption (AEAD: `XChaCha20-Poly1305` + `Argon2id` target on native; WebCrypto `PBKDF2-SHA256` 150,000 iterations + `AES-256-GCM` on web preview).
  - Rejects wrong passwords and any tampered ciphertext/manifest payloads (verified in `phase6.test.ts`).
- **User-Friendly File Export & Import:**
  - **Backup Data:** Encrypts full financial snapshot (including incomes, expenses, transfers, assets, liabilities, policies, scenarios, custom accounts) and downloads `lifeguard-backup-YYYY-MM-DD.lgb.json`.
  - **Restore Data:** Native file picker (`pickWebBackupFile`) accepts `.lgb.json` / `.json` files directly, with an optional manual JSON paste fallback.

---

## 4. Log Sanitization & Permanent Erasure

- **Log Sanitizer (`apps/mobile/src/security/logSanitizer.ts`):** Redacts financial amounts, PINs, passwords, and sensitive identifiers before any diagnostic output.
- **Danger Zone Erasure:** Users can permanently wipe all local financial records from Settings → *Danger Zone* after typing `DELETE` to confirm.

---

## 5. Governance Documents

- [Threat Model](./security/THREAT_MODEL.md)
- [Security Evidence Register](./security/EVIDENCE_REGISTER.md)
