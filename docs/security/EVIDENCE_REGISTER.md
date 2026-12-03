# Lifeguard Finance — Compliance Evidence Register

**Owner:** Security Engineering  
**Version:** 1.1  
**Last Updated:** 2026-12-03  

> **Security Governance Policy:** Controls are never marked `Verified (Production)` solely from code generation; unit/contract verification is tracked separately from physical Android/iOS device verification.

| Evidence ID | Requirement | Standard | Evidence Location | Automated Status | Physical Device Status |
|---|---|---|---|---|---|
| EV-001 | LF-SEC-001 (Encrypted SQLite/Vault + DEK) | ISO 27002 / MASVS-STORAGE | `apps/mobile/src/security/security.test.ts`, `hardening.test.ts`, `packages/database/src/tests/` | Passed (Contract, Hardening & SQLite 3.47) | Pending Phase 7 Real-Device Build |
| EV-002 | LF-SEC-002 (PBKDF2 PIN, Persisted Lockout, Biometrics) | ISO 27002 / MASVS-AUTH | `apps/mobile/src/security/phase6.test.ts`, `priority1.test.ts`, `hardening.test.ts`, `AppLockGate.tsx` | Passed | Pending Phase 7 Real-Device Build |
| EV-003 | LF-SEC-003 (Cross-Platform XChaCha20-Poly1305 AEAD) | ISO 27002 / MASVS-CRYPTO | `apps/mobile/src/security/universalCrypto.ts`, `backupCrypto.ts`, `phase6.test.ts`, `hardening.test.ts` | Passed | Pending Phase 7 Real-Device Build |
| EV-004 | LF-SEC-004 (Encrypted Local & Zero-Knowledge Drive Backup) | ISO 27002 / MASVS-STORAGE | `apps/mobile/src/security/phase6.test.ts`, `hardening.test.ts`, `googleDriveBackup.ts`, `tempFileCleaner.ts` | Passed | Pending Phase 7 Real-Device Build |
| EV-005 | LF-SEC-005 (Privacy, Log Sanitization, Deletion) | ISO 27701 / 29100 / MASVS-PRIVACY | `apps/mobile/src/security/security.test.ts`, `mvp.test.ts` | Passed | Pending Phase 7 Real-Device Build |
| EV-006 | LF-SEC-006 (Strict TS, Zod, Parameterized SQL) | NIST SSDF / MASVS-CODE | `pnpm run typecheck`, `pnpm run test`, `.github/workflows/ci.yml` | Passed (39 tests / 5 packages) | N/A (CI Gate) |
| EV-007 | LF-SEC-007 (Future Cloud API Security) | NIST CSF / MASVS-NETWORK | Deferred to Phase 8 | Deferred | Deferred |
