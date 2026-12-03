# Lifeguard Finance — Threat Model & Security Controls

**Owner:** Security Engineering  
**Version:** 1.0  
**Last Updated:** 2026-12-03  
**Scope:** Local-First Mobile Application (Android & iOS MVP, Phases 1–7)

| Threat | Severity | Implemented Mitigation | Verification |
|---|---|---|---|
| Device theft / unauthorized access | High | `AppLockGate` (PIN + throttling + auto-lock) + SQLCipher DB encryption | `phase6.test.ts`, real-device QA |
| Local DB file extraction | Critical | `op-sqlite` + SQLCipher + 256-bit CSPRNG DEK in Android Keystore / iOS Keychain | `security.test.ts`, real-device PoC |
| Backup file theft or tampering | High | Authenticated encryption (`XChaCha20-Poly1305` + `Argon2id`) + AAD manifest verification | `phase6.test.ts` |
| Shoulder-surfing / App-switcher leak | Medium | Global Hide Financial Amounts mode + `AppLockGate` background privacy overlay | Manual + UI verification |
| Sensitive data in logs / crash reports | High | `sanitizeLogPayload` strips amounts, keys, PINs, passwords, tokens; zero ad analytics | `security.test.ts` |
| SQL injection / invalid input | High | Parameterized SQL in typed Repositories + Zod schema validation + SQLite `CHECK`/FK constraints | `constraints.test.ts`, `contracts.test.ts` |
| Accidental financial data loss on restore | High | Atomic pre-restore validation (`decryptAndVerifyBackup`) rejects bad files before touching local DB | `phase6.test.ts` |

## Honest Security Limitations
- No mobile application can guarantee absolute protection on a fully compromised (rooted/jailbroken) device.
- Local-only financial data cannot be recovered after device loss or uninstallation unless the user has exported an encrypted backup and retained the backup password.
