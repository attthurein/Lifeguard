# Lifeguard Finance — Threat Model & Security Controls

**Owner:** Security Engineering  
**Version:** 1.1  
**Last Updated:** 2026-12-03  
**Scope:** Local-First Mobile Application (Android & iOS MVP, Phases 1–7 + Security Hardening)

| Threat | Severity | Implemented Mitigation | Verification |
|---|---|---|---|
| Device theft / unauthorized access | High | `AppLockGate` (PBKDF2-SHA256 PIN + persisted lockout throttling + Biometric fallback) + at-rest vault encryption | `phase6.test.ts`, `priority1.test.ts`, `hardening.test.ts`, real-device QA |
| Local DB / vault file extraction | Critical | At-rest vault encryption + `op-sqlite`/SQLCipher adapter + 256-bit CSPRNG DEK in Android Keystore / iOS Keychain | `security.test.ts`, `hardening.test.ts`, real-device PoC |
| Backup file theft or tampering (local or Drive) | High | Cross-platform AEAD (`XChaCha20-Poly1305` via `universalCrypto.ts`) + AAD manifest verification + zero-knowledge Drive uploads | `phase6.test.ts`, `hardening.test.ts` |
| Temporary export cache exposure | Medium | `tempFileCleaner.ts` removes temporary backup/report files from local cache after export | `hardening.test.ts` |
| Shoulder-surfing / App-switcher leak | Medium | Global Hide Financial Amounts mode + `AppLockGate` background privacy overlay | Manual + UI verification |
| Sensitive data in logs / crash reports | High | `sanitizeLogPayload` strips amounts, keys, PINs, passwords, tokens; zero ad analytics | `security.test.ts` |
| SQL injection / invalid input | High | Parameterized SQL in typed Repositories + Zod schema validation + SQLite `CHECK`/FK constraints | `constraints.test.ts`, `contracts.test.ts` |
| Accidental financial data loss on restore | High | Atomic pre-restore validation (`decryptAndVerifyBackup`) rejects bad files before touching local DB | `phase6.test.ts`, `hardening.test.ts` |

## Honest Security Limitations
- No mobile application can guarantee absolute protection on a fully compromised (rooted/jailbroken) device.
- Local-only financial data cannot be recovered after device loss or uninstallation unless the user has exported an encrypted backup and retained the backup password.
