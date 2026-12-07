# Lifeguard Finance — Documentation

**Lifeguard Finance** (*"Protect Your Future."*) is a **Mobile-First, Offline-First, Local-First** personal financial protection and household planning application built with **React Native (Expo)**, **TypeScript**, **Zustand**, **SQLite / SQLCipher**, and **BigInt exact minor-unit monetary arithmetic**.

---

## Documentation Index

| Document | Description |
| --- | --- |
| `Lifeguard-website/manual/index.html` | Standalone bilingual (English / Myanmar) User Manual website hosted under `/manual/` with live search, Dark/Light mode, and Print/PDF export (also available offline inside the app under Settings → User Guide & Help). |
| [FEATURES_AND_FUNCTIONS.md](./FEATURES_AND_FUNCTIONS.md) | Complete reference of all implemented screens, features, user workflows, UI components, Zustand store actions, and calculation formulas. |
| [ARCHITECTURE_AND_PACKAGES.md](./ARCHITECTURE_AND_PACKAGES.md) | Monorepo structure, package responsibilities, ISO 4217 currency system, exact `BigInt` monetary model, SQLite 18-table schema & migrations, and testing. |
| [SECURITY_AND_PRIVACY.md](./SECURITY_AND_PRIVACY.md) | Local-first security controls, PBKDF2-SHA256 App Lock PIN & biometrics, Encrypted Local & Zero-Knowledge Google Drive Backup (`.lgb.json`), log sanitization, cache cleanup, and data erasure. |
| [FUTURE_PLAN.md](./FUTURE_PLAN.md) | Completed milestones and upcoming deferred roadmap items. |
| [security/THREAT_MODEL.md](./security/THREAT_MODEL.md) | Threat model covering device loss, backup tampering, local storage exposure, and mitigations. |
| [security/EVIDENCE_REGISTER.md](./security/EVIDENCE_REGISTER.md) | Security & ISO-aligned verification evidence register. |
| [brand/LOGO_CONCEPT.md](./brand/LOGO_CONCEPT.md) | Brand identity, logo construction, and visual design tokens. |

---

## Quick Start

```bash
# Install dependencies
pnpm install

# Run monorepo TypeScript typecheck (all 5 packages)
pnpm run typecheck

# Run full automated test suite (39 unit tests across 16 test files in 5 packages)
pnpm run test

# Start Expo dev server (Web / Android / iOS)
pnpm run dev:mobile
```

---

## Core Design Principles

1. **Offline-First & Local-First:** All financial data lives on the user's device with zero mandatory cloud account or financial-data tracking.
2. **Exact Monetary Arithmetic:** All monetary values use `BigInt` minor units honoring **ISO 4217** exponents — never JavaScript floating-point numbers.
3. **Bilingual First (English & Myanmar Unicode):** Full 100% key-parity localization (`en.json` / `my.json`) with Myanmar-aware line-height typography (`1.75x–1.85x`) to prevent diacritic clipping.
4. **Premium Minimal Fintech UX:** Dark Navy, Light, and System themes; fixed sticky page headers; floating downward dropdowns; and non-destructive modal workflows.
