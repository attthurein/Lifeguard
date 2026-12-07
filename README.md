# Lifeguard Finance

**Protect Your Future.**

Mobile-first, offline-first, local-first personal financial protection and resilience platform for Android and iOS.

- **Official Website:** https://lifeguard.thurein.me
- **Web App (PWA — iOS / Desktop):** https://lifeguard-app.thurein.me
- **Online User Manual:** https://lifeguard.thurein.me/manual/
- **Android APK Releases:** https://github.com/attthurein/Lifeguard/releases
- **Changelog:** [CHANGELOG.md](./CHANGELOG.md)
- **Bug Reports & Contact:** [GitHub Issues](https://github.com/attthurein/Lifeguard/issues) · thurein.netlab@gmail.com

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
| `@noble/ciphers` / `@noble/hashes` | `^1.3.0` / `^1.8.0` | Cross-platform audited XChaCha20-Poly1305 AEAD & PBKDF2-SHA256 |
| `expo-secure-store` | `~14.0.1` | Hardware-backed secure key storage (Keychain / Keystore) |
| `expo-local-authentication` | `~15.0.2` | Biometric & device-level app unlock support |
| `expo-screen-capture` | `~7.0.1` | Screenshot & screen-recording protection (`FLAG_SECURE`) |
| `expo-crypto` | `~14.0.2` | Native hardware CSPRNG (`getRandomBytes`) for Android/iOS Hermes |
| `expo-auth-session` / `expo-web-browser` | `~6.0.3` / `~14.0.2` | Optional OAuth flow for zero-knowledge Google Drive `appDataFolder` backup |
| `expo-file-system` | `~18.0.12` | Local encrypted backup file (`.lgb.json`) read/write |
| `expo-document-picker` | `~13.0.3` | Selecting encrypted backup files during restore |
| `expo-sharing` | `~13.0.1` | Exporting encrypted backups & CSV/PDF reports via OS share sheet |
| `expo-notifications` | `~0.29.14` | Privacy-safe local offline reminders |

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

## Building & Releasing the App (EAS Cloud Build)

Build profiles are configured in [`apps/mobile/eas.json`](./apps/mobile/eas.json):
- **`preview`**: Direct-install Android `.apk` (for testing & GitHub Releases)
- **`production`**: Signed Android `.aab` (Google Play Store) and iOS `.ipa` (TestFlight / App Store)
- **`development`**: Internal Expo development client build

### 1. First-Time Setup
```bash
# Install EAS CLI globally (no admin required with pnpm)
pnpm add -g eas-cli

# Login & link Expo project (one-time)
cd apps/mobile
eas login
eas init
```

### 2. Build Android APK (Preview / Direct Install)
```powershell
cd apps/mobile
# Skip slow local fingerprint calculation on Windows if desired:
$env:EAS_SKIP_AUTO_FINGERPRINT="1"; eas build -p android --profile preview
```
- When prompted `Generate a new Android Keystore?`, choose **Yes** (managed securely in EAS Cloud).
- You can close your terminal once `Build queued...` appears — EAS builds in the cloud and emails/provides the `.apk` download link & QR code when finished.

### 3. Build Android Play Store Bundle (AAB)
```bash
cd apps/mobile
eas build -p android --profile production
```
*(Increment `expo.android.versionCode` in [`apps/mobile/app.json`](./apps/mobile/app.json) before each Play Store release.)*

### 4. Build iOS (Requires Paid Apple Developer Account)
```bash
cd apps/mobile
eas device:create                        # Register physical iPhone UDID (one-time)
eas build -p ios --profile preview       # Ad-hoc installable build
eas build -p ios --profile production    # TestFlight / App Store build
```

### 5. Useful EAS & Release Verification Commands
```powershell
# Check build status & download URLs
eas build:list --platform android --limit 5

# Cancel a queued build before submitting a newer version
eas build:cancel <BUILD_ID>

# Compute SHA-256 checksum for GitHub Releases / website verification
Get-FileHash lifeguard-finance-v0.2.0.apk -Algorithm SHA256
```

## Contributing, Bug Reports & Security

- **Contributing:** See [CONTRIBUTING.md](./CONTRIBUTING.md) for local setup, coding standards (BigInt monetary math, EN/MY i18n parity), and pull request guidelines.
- **Bug Reports & Feature Requests:** Open an issue via [GitHub Issues](https://github.com/attthurein/Lifeguard/issues) or email **thurein.netlab@gmail.com** (never include personal financial balances, PINs, or backup files).
- **Security Disclosures:** See [SECURITY.md](./SECURITY.md) for responsible disclosure instructions.
- **License:** Released under the [MIT License](./LICENSE).

## Built with AI (Learning & Vibe Coding Credits)

This independent project was built by applying AI workflow and engineering concepts learned from the **[Google AI Professional Certificate](https://www.coursera.org/specializations/google-ai)** on Coursera, and vibe-coded using **[Google Antigravity](https://antigravity.google)** powered by **Gemini** (**Flash** & **Neon Medium**) — combining human product direction, real-device testing, and AI-assisted architecture, UI, security hardening, and documentation.
