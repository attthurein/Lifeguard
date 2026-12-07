# Lifeguard Finance — Future Plan & Deferred Roadmap

This document tracks the planned enhancements deferred for upcoming milestones, keeping the core local-first, offline-first experience focused and reliable.

---

## Completed Milestones (Current Release)
- **Core Personal Finance & Protection:** Guided 7-step Onboarding (auto-launched on first run, Personal Profile required before Skip), Home Dashboard, Activity (Income / Expense / Account Transfers / Multi-Wallet Balances with 2-line mobile rows & live auto-comma inputs), Protection Center (Emergency Fund, Risk Simulator with Snapshot Comparison, Insurance Vault), Assets & Liabilities, Bilingual i18n (EN / MY), 43 ISO Currencies, Dark/Light/System themes.
- **Priority 1 (Production Readiness):** Local Persistence & Auto-Hydration (App Sandbox + Android Keystore / iOS Keychain), Native Mobile Encrypted Backup & Restore (`.lgb.json` with Confirm Password & visibility toggle), Biometric Unlock (Face ID / Fingerprint) with 2-step PIN fallback, Android EAS Build configuration (`apps/mobile/eas.json`).
- **Priority 2 (Daily Usability & Planning):** Monthly / Custom Date Range Filter, 6-Month Cash Flow Trend & Category Breakdown Charts, Monthly Category Budgets & Alerts, Recurring Transactions with one-tap posting, Privacy-safe Offline Local Notifications with customizable Time & Lead Days.
- **Selected Priority 3 & 4 Deliverables:**
  - **Debt Payoff Planner:** Avalanche vs. Snowball strategy comparison.
  - **Real-World Savings Goals (Transfer + Earmarking):** Reserved for Goals vs. Free Liquid Cash summary bar, plus Top Up with Source Account transfer logging into Activity.
  - **Multi-Currency Unified Net Worth & Quick Switcher:** 1-tap Home currency switcher (`MMK ▾`), automatic `All ~` / `Single` consolidated view when 2+ currencies have records, and offline manual **Exchange Rates** editor persisted locally & in backups (`multiCurrency.ts`, `ExchangeRatesModal.tsx`).
  - **Financial Reports:** Period-selectable UTF-8 CSV & Printable PDF Financial Statement Export.
- **Security Hardening:** At-Rest Vault Encryption (`XChaCha20-Poly1305`), native Android/iOS CSPRNG (`expo-crypto` fallback), PBKDF2-SHA256 PIN hashing with 2-step confirm, Verify Current PIN before disable, Auto-Lock Timeout selector, persisted lockout state across restarts, screenshot protection (`expo-screen-capture` / `FLAG_SECURE`), `android.allowBackup: false`, optional Zero-Knowledge Google Drive Backup, and temporary export cache cleanup (`tempFileCleaner.ts`).

---

## Upcoming / Future Plan Items

### 1. Financial Resilience Score (0–100) & Action Plan
- **Goal:** Provide a unified, transparent financial protection score combining:
  - Emergency Fund coverage months vs target
  - Debt-to-Income (DTI) ratio
  - Monthly net savings rate
  - Active Insurance coverage presence
- **Deliverables:** Pure deterministic scoring function in `@lifeguard/calculations` + Dashboard resilience gauge + actionable checklist ("Next best step to strengthen protection").

### 2. Insurance Vault → Risk Simulator Auto-Sync
- **Goal:** Allow one-tap autofill of Protection Payout inside the Risk Simulator from active Health, Life, or Accident policies stored in the Insurance Policy Vault.
- **Deliverables:** Policy selector chip inside `RiskSimulatorView` with clear disclaimer that payouts are user-entered estimates.

### 3. Encrypted Receipt & Policy Document Attachments
- **Goal:** Attach local photos/PDFs of KBZPay/WavePay transfer slips, bills, and insurance policy documents directly to transactions and policies.
- **Deliverables:** Local sandboxed attachment storage (`expo-image-picker` / `expo-document-picker`) with optional inclusion in encrypted backups.

### 4. Native SQLCipher Production Binding & Deferred Cloud Sync (Phase 8)
- **Native SQLCipher Production Build:** Bind `OpSqliteEncryptedAdapter` + `SecureKeyManager` in EAS custom dev-client / release builds for full database-level AES-256 SQLCipher encryption alongside Keystore/Keychain DEK management.
- **Optional Cloud Sync (Deferred Phase 8):** End-to-end encrypted opt-in sync (see `infra/future-cloud/README.md`) while keeping 100% offline/local-only usage as the default.
