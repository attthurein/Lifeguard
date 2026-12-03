# Lifeguard Finance — Compliance Evidence Register

**Owner:** Security Engineering  
**Version:** 1.0  
**Last Updated:** 2026-12-03  

> **Policy (`ISO.md` Section 7):** Controls are never marked `Verified (Production)` solely from code generation; unit/contract verification is tracked separately from physical Android/iOS device verification.

| Evidence ID | Requirement | Standard | Evidence Location | Automated Status | Physical Device Status |
|---|---|---|---|---|---|
| EV-001 | LF-SEC-001 (Encrypted SQLite + DEK) | ISO 27002 / MASVS-STORAGE | `apps/mobile/src/security/security.test.ts`, `packages/database/src/tests/` | Passed (Contract & SQLite 3.47) | Pending Phase 7 Real-Device Build |
| EV-002 | LF-SEC-002 (PIN, Throttling, Auto-Lock) | ISO 27002 / MASVS-AUTH | `apps/mobile/src/security/phase6.test.ts`, `AppLockGate.tsx` | Passed | Pending Phase 7 Real-Device Build |
| EV-003 | LF-SEC-003 (Cryptography & AEAD) | ISO 27002 / MASVS-CRYPTO | `apps/mobile/src/security/backupCrypto.ts`, `phase6.test.ts` | Passed | Pending Phase 7 Real-Device Build |
| EV-004 | LF-SEC-004 (Encrypted Backup & Restore) | ISO 27002 / MASVS-STORAGE | `apps/mobile/src/security/phase6.test.ts` | Passed | Pending Phase 7 Real-Device Build |
| EV-005 | LF-SEC-005 (Privacy, Log Sanitization, Deletion) | ISO 27701 / 29100 / MASVS-PRIVACY | `apps/mobile/src/security/security.test.ts`, `mvp.test.ts` | Passed | Pending Phase 7 Real-Device Build |
| EV-006 | LF-SEC-006 (Strict TS, Zod, Parameterized SQL) | NIST SSDF / MASVS-CODE | `pnpm run typecheck`, `pnpm run test`, `.github/workflows/ci.yml` | Passed | N/A (CI Gate) |
| EV-007 | LF-SEC-007 (Future Cloud API Security) | NIST CSF / MASVS-NETWORK | Deferred to Phase 8 | Deferred | Deferred |
