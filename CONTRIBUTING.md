# Contributing to Lifeguard Finance

Thank you for your interest in contributing to **Lifeguard Finance**!

Lifeguard Finance is an **offline-first, local-first, zero-knowledge** personal financial protection app for Android, iOS, and Offline PWA Web. Every contribution should preserve user privacy, deterministic financial accuracy, and mobile/desktop usability.

---

## Quick Start

### Prerequisites
- **Node.js** `22.13+` *(required by `pnpm@11.4.0`)*
- **pnpm** `11+` (`corepack enable` will activate the exact version in `package.json`)

### Install & Verify
```bash
pnpm install
pnpm run typecheck
pnpm run test
```

### Run Locally
```bash
# Start Expo dev server (Android, iOS, Web preview)
pnpm --filter @lifeguard/mobile start

# Test production PWA web export (apps/mobile/dist)
pnpm --filter @lifeguard/mobile run build:web
```

---

## Core Engineering Rules

1. **Zero-Knowledge & Offline-First:**
   - Never add third-party analytics, telemetry, ad SDKs, or background network calls that transmit user financial data.
   - All core features must work 100% offline.
2. **Exact Monetary Math (`BigInt`):**
   - Store and calculate all monetary values in minor units using `BigInt` (see `@lifeguard/calculations` and `apps/mobile/src/utils/multiCurrency.ts`). Never use floating-point arithmetic for balances.
3. **Bilingual i18n Parity (EN / MY):**
   - Every new UI string must be added to both `apps/mobile/src/i18n/locales/en.json` and `apps/mobile/src/i18n/locales/my.json`.
   - `apps/mobile/src/i18n/i18n.test.ts` enforces 100% key parity.
4. **Mobile-First & Responsive Web Safe:**
   - Test long Burmese labels on narrow phones (~360px width) using `flexWrap: 'wrap'` and `flexShrink: 1` where needed.
   - Keep Desktop Web enhancements (`useResponsiveLayout().isDesktopWeb`, `>= 960px`) cleanly isolated so Android/iOS native layouts stay unaffected.
5. **Never Log Sensitive Data:**
   - Never log amounts, account names, PINs, or backup passwords in `console.log` or error reports.

---

## Submitting a Pull Request

1. Fork the repository and create a descriptive branch (`feat/...`, `fix/...`, `docs/...`).
2. Keep changes focused and include unit tests for new calculation, security, or service logic.
3. Verify all checks pass before opening your PR:
   ```bash
   pnpm run typecheck
   pnpm run test
   ```
4. Fill out the Pull Request template and include screenshots for UI changes (with amounts hidden using the Eye toggle).

---

## Reporting Bugs or Suggesting Features

- Use our [GitHub Issue Templates](https://github.com/attthurein/Lifeguard/issues/new/choose) for bug reports and feature requests.
- For security vulnerabilities, see [SECURITY.md](./SECURITY.md) — **do not** open a public issue.
- For direct support or privacy-sensitive crash logs, email **thurein.netlab@gmail.com**.
- **Privacy Reminder:** Never attach real `.lgb.json` backups, PINs, or screenshots containing private account numbers.

---

## License

By contributing to Lifeguard Finance, you agree that your contributions will be licensed under the repository's [MIT License](./LICENSE).
