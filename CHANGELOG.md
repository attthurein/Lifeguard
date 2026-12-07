# Changelog

All notable changes to **Lifeguard Finance** are documented in this file.

---

## [v0.2.0] — 2026-12-07 (Android Build 2)

### Highlights
- **Multi-Currency System (43 ISO 4217 Currencies):** Record Income, Expenses, Transfers, Assets, Liabilities, Savings Goals, and Insurance Policies in any ISO currency with searchable dropdowns.
- **Unified Net Worth & Offline Exchange Rates CRUD:** 1-tap Home currency switcher (`MMK ▾`), automatic `All ~ / Single` consolidated Net Worth view, and a full offline Exchange Rates manager (`Settings → Exchange Rates`) with custom rate add/edit/delete/reset.
- **Real-World Savings Goals (Transfer + Earmarking):** Track `Reserved for Goals` vs. `Free Liquid Cash` and log Top Ups from any source account directly into Activity; Goal Categories upgraded to a clean dropdown.
- **Full-Screen Offline User Guide & Help Center:** 7 bilingual (EN / MY) chapters + FAQ with keyword search and Previous/Next chapter navigation.
- **Privacy-Safe Crash & Bug Reporter:** Global Error Boundary recovery screen that sanitizes all personal/financial details (emails, balances, PINs, tokens, paths) before opening Email or Share Sheet.

### Mobile UX & Security Fixes
- **20× Faster Android PIN Lock & Unlock:** Tuned PBKDF2-SHA256 for Android Hermes (sub-second save & unlock, down from 10–15s) with automatic transparent upgrade for existing v0.1.0 PINs and instant modal dismissal.
- **Fixed Auto-Lock Timeout:** Added in-app inactivity idle timer (`30s / 1m / 5m`) alongside immediate (`0s`) background lock and screen-off/tab-switch detection.
- **Native Android CSPRNG (`expo-crypto`):** Fixed PIN setup, encrypted vault, and encrypted `.lgb.json` backups on Android Hermes devices.
- **Smart Auto-Flip Dropdowns & Mobile Polish:** Dropdowns near the bottom of modals now automatically open upward; added live thousand-comma number formatting, 2-step Confirm PIN & Backup Password, password show/hide eye toggle, 2-line mobile Activity rows, and a bottom floating Toast Snackbar.
- **Onboarding & Sample Data Cleanup:** Auto-launches Onboarding on first install, removes clutter from Settings/Home, and adds one-tap **Clear Sample Test Data** in Settings.

### Verification (SHA-256)
Replace the placeholder below with the output of `Get-FileHash .\lifeguard-finance-v0.2.0.apk -Algorithm SHA256` when publishing the GitHub Release:
- `SHA-256: <PASTE_64_CHAR_HEX_CHECKSUM_HERE>`

---

## [v0.1.0] — Initial Release (Android Build 1)
- Core offline-first personal finance & protection suite: Home Dashboard, Activity & Multi-Wallets, Analytics Charts, Monthly Budgets & Recurring Transactions, Emergency Fund & Shock Simulator, Insurance Policy Vault, Assets & Liabilities, Debt Payoff Planner, Local Encrypted Vault (`XChaCha20-Poly1305`), Biometric/PIN App Lock, Encrypted `.lgb.json` Backup/Restore, CSV/PDF Export, and Bilingual EN/MY UI.
