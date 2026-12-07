# Lifeguard Finance — Security & Privacy Architecture

Lifeguard Finance is engineered as a **Local-First, Privacy-First** personal finance application.

---

## 1. Local Storage & Database Encryption

- **No Mandatory Cloud Account:** All financial records remain on the user's device.
- **At-Rest Vault Persistence (`apps/mobile/src/services/localPersistence.ts`):** Encrypts persisted local state with a 256-bit DEK stored in hardware-backed key storage (Android Keystore / iOS Keychain) using `XChaCha20-Poly1305` and automatically hydrates on startup.
- **Android Cloud Backup Disabled (`apps/mobile/app.json`):** `android.allowBackup` is explicitly set to `false` so unencrypted app files are never auto-backed-up by OS backup agents.
- **Cross-Platform Hardware CSPRNG (`apps/mobile/src/security/universalCrypto.ts`):** Uses `crypto.getRandomValues` on Web/Node and automatically falls back to native `expo-crypto` `getRandomBytes()` on Android/iOS Hermes runtimes.
- **SQLCipher Integration (`apps/mobile/src/database/sqlcipherAdapter.ts`):** Prepared for encrypted native SQLite storage via `op-sqlite` (with `expo-sqlite` fallback).
- **Hardware Key Management (`apps/mobile/src/security/keyManager.ts`):** Database encryption keys are never stored in `AsyncStorage` or `app_settings`.

---

## 2. App Lock & Privacy Controls

- **PIN Lock (`apps/mobile/src/security/appLock.ts`, `AppLockGate.tsx`):**
  - Supports `4–8` digit user PINs validated via `isValidPinFormat()` with **2-step Confirm PIN** setup and **Verify Current PIN** required before disabling App Lock.
  - PINs are never stored in plaintext; hashed with **PBKDF2-SHA256 (60,000 iterations) + CSPRNG salt** (`pinRecord`).
  - Brute-force protection with progressive exponential lockout throttling persisted across app restarts (`pinLockState`, verified in `hardening.test.ts`).
  - **Configurable Auto-Lock Timeout:** Users can choose `Immediate`, `30 seconds`, `1 minute`, or `5 minutes`.
  - **Biometric Unlock (`apps/mobile/src/security/biometricAuth.ts`):** Face ID / Fingerprint unlock with PIN fallback; treated strictly as an access control gate, never a replacement for database encryption.
- **Screenshot & Screen-Recording Protection (`AppLockGate.tsx`):** Enables OS-level screen capture protection (`expo-screen-capture` / Android `FLAG_SECURE`) on mobile devices to block screenshots and task-switcher previews.
- **Amount Privacy Masking:** One-tap global toggle (`Hide Financial Amounts`) replaces all rendered monetary values with `••••••`.

---

## 3. Encrypted Local & Zero-Knowledge Cloud Backup

- **Authenticated Encryption (`apps/mobile/src/security/universalCrypto.ts`, `backupCrypto.ts`, `backupFileService.ts`, `webBackupService.ts`):**
  - Backup archives (`.lgb.json`) carry a structured manifest, salt, nonce, ciphertext, and authentication tag.
  - Enforces a minimum 10-character backup password with **Confirm Backup Password** verification and inline Eye (Show/Hide) visibility toggle.
  - Uses cross-platform authenticated encryption (`XChaCha20-Poly1305` via `universalCrypto.ts` + WebCrypto `PBKDF2-SHA256` / `AES-256-GCM` compatibility).
  - Rejects wrong passwords and any tampered ciphertext/manifest payloads (verified in `phase6.test.ts` and `hardening.test.ts`).
- **User-Friendly File Export & Import:**
  - **Backup Data:** Encrypts full financial snapshot (including incomes, expenses, transfers, assets, liabilities, policies, scenarios, budgets, recurring items, savings goals, custom accounts, and custom offline exchange rates) and exports `lifeguard-backup-YYYY-MM-DD.lgb.json`.
  - **Restore Data:** Native/web file picker accepts `.lgb.json` / `.json` files directly, with an optional manual JSON paste fallback.
- **Optional Zero-Knowledge Google Drive Backup (`apps/mobile/src/security/googleDriveBackup.ts`, `GoogleDriveBackupModal.tsx`):**
  - Uses imperative `expo-auth-session` OAuth (`ResponseType.Token` on Web, PKCE `ResponseType.Code` on Android/iOS) scoped strictly to `drive.appdata`.
  - Client-side encryption is strictly enforced before any upload so Google Drive only ever receives opaque authenticated ciphertext.

---

## 4. Log Sanitization, Cache Cleanup & Permanent Erasure

- **Log Sanitizer (`apps/mobile/src/security/logSanitizer.ts`):** Redacts financial amounts, PINs, passwords, and sensitive identifiers before any diagnostic output.
- **Temporary File Cleaner (`apps/mobile/src/security/tempFileCleaner.ts`):** Cleans up temporary exported backup and report files from local cache directories after sharing/export.
- **Danger Zone Erasure:** Users can permanently wipe all local financial records from Settings → *Danger Zone* after typing `DELETE` to confirm.

---

## 5. Governance Documents

- [Threat Model](./security/THREAT_MODEL.md)
- [Security Evidence Register](./security/EVIDENCE_REGISTER.md)
