# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `0.2.x` | Yes |
| `< 0.2.0` | No — please upgrade to the latest release |

## Security Architecture Highlights

Lifeguard Finance is designed to protect sensitive personal financial records locally on-device:
- **At-Rest Local Vault Encryption:** `XChaCha20-Poly1305` authenticated encryption with a 256-bit Data Encryption Key stored in Android Keystore / iOS Keychain (`expo-secure-store`).
- **App Lock:** Biometric authentication (Face ID / Fingerprint) with PBKDF2-HMAC-SHA256 PIN hashing, CSPRNG salt, and persisted exponential lockout throttling.
- **Encrypted Backups:** Cross-platform `.lgb.json` archives encrypted with `XChaCha20-Poly1305` + `PBKDF2-HMAC-SHA256` and AAD manifest binding.
- **Privacy-Safe Crash Reporting:** Automatic redaction of emails, 6+ digit numbers, bearer/JWT tokens, and OS usernames before any report is shown to the user.

For full details, see [docs/SECURITY_AND_PRIVACY.md](./docs/SECURITY_AND_PRIVACY.md) and [docs/security/THREAT_MODEL.md](./docs/security/THREAT_MODEL.md).

## Reporting a Vulnerability

If you discover a security vulnerability, **please do not open a public GitHub issue**.

Instead, report it privately via email:
- **Email:** thurein.netlab@gmail.com
- **Subject:** `[Security] Lifeguard Finance — <short summary>`

Please include:
1. A clear description of the vulnerability and potential impact.
2. Steps to reproduce or proof-of-concept (without any real user data).
3. Affected app version and platform (Android / iOS / Web).

We aim to acknowledge security reports within 72 hours and coordinate a fix before public disclosure.
