# Lifeguard Finance

**Protect Your Future.**

Mobile-first, offline-first, local-first personal financial protection and resilience platform for Android and iOS.

## Architecture & Brand Documentation

- [docs/README.md](./docs/README.md) — Documentation Index
- [docs/ARCHITECTURE_AND_PACKAGES.md](./docs/ARCHITECTURE_AND_PACKAGES.md) — System Architecture & Workspace Packages
- [docs/FEATURES_AND_FUNCTIONS.md](./docs/FEATURES_AND_FUNCTIONS.md) — Features & Functional Overview
- [docs/SECURITY_AND_PRIVACY.md](./docs/SECURITY_AND_PRIVACY.md) — Security Architecture & Privacy Specification
- [docs/security/THREAT_MODEL.md](./docs/security/THREAT_MODEL.md) — Threat Model
- [docs/security/EVIDENCE_REGISTER.md](./docs/security/EVIDENCE_REGISTER.md) — Security & Compliance Evidence Register
- [docs/brand/LOGO_CONCEPT.md](./docs/brand/LOGO_CONCEPT.md) — Official Logo Concept & Brand Identity Specification
- [docs/FUTURE_PLAN.md](./docs/FUTURE_PLAN.md) — Roadmap & Future Plan

## Monorepo Structure

```text
apps/
  mobile/               # React Native + Expo + Expo Router (Android, iOS & Web preview)
packages/
  design-tokens/        # Centralized Dark/Light colors, typography, spacing, radius
  contracts/            # Shared Zod schemas, enums, and domain types
  calculations/         # Pure TypeScript financial & risk calculation engine
  database/             # Encrypted SQLite (SQLCipher) schema, migrations, repositories
docs/
  brand/                # Logo Concept & brand identity documentation
  security/             # Security governance, threat model & compliance evidence
infra/
  future-cloud/         # Deferred Phase 8 Django + PostgreSQL blueprints
```

## Tech Stack & Core Packages

### Mobile App & UI (`apps/mobile`)
| Package | Version | Purpose |
|---|---|---|
| `expo` | `~52.0.37` | Cross-platform mobile runtime & native modules |
| `react-native` | `0.76.9` | Native Android & iOS UI framework |
| `react` / `react-dom` | `18.3.1` | Core UI component library |
| `expo-router` | `~4.0.17` | File-based navigation & typed routes |
| `react-native-screens` | `~4.4.0` | Native navigation screen primitives |
| `react-native-safe-area-context` | `4.12.0` | Safe area insets across notches & status bars |
| `lucide-react-native` | `^0.475.0` | Minimalist vector icon set |
| `react-native-svg` | `15.8.0` | SVG rendering support |
| `react-native-web` | `~0.19.13` | Browser preview support for mobile screens |

### State, Validation & Internationalization
| Package | Version | Purpose |
|---|---|---|
| `zustand` | `^5.0.3` | Lightweight local-first state management |
| `zod` | `^3.24.2` | Strict schema & domain contract validation (`@lifeguard/contracts`) |
| `i18next` / `react-i18next` | `^24.2.2` / `^15.4.0` | Bilingual English (`en`) & Myanmar (`my`) localization |

### Security, Local Storage & Device APIs
| Package | Version | Purpose |
|---|---|---|
| `expo-secure-store` | `~14.0.1` | Hardware-backed secure key storage (Keychain / Keystore) |
| `expo-local-authentication` | `~15.0.2` | Biometric & device-level app unlock support |
| `expo-crypto` | `~14.0.2` | Cryptographic primitives for local encryption & backup |
| `expo-file-system` | `~18.0.12` | Local encrypted backup file (`.lgb.json`) read/write |
| `expo-document-picker` | `~13.0.3` | Selecting encrypted backup files during restore |
| `expo-sharing` | `~13.0.1` | Exporting encrypted backups via OS share sheet |
| `expo-notifications` | `~0.29.14` | Local offline reminders |

### Monorepo Tooling, Language & Testing
| Package | Version | Purpose |
|---|---|---|
| `pnpm` | `11.4.0` | Workspace package manager |
| `turbo` | `^2.4.0` | Monorepo task runner & caching |
| `typescript` | `^5.7.3` | End-to-end static type safety |
| `vitest` | `^3.0.5` | Fast unit & security integration test runner |

## Quick Commands

```bash
pnpm install
pnpm run typecheck
pnpm run test
pnpm run dev:mobile
```
