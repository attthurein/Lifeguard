# Lifeguard Finance — Future Plan & Deferred Roadmap

This document tracks the planned enhancements deferred for upcoming milestones, keeping the core local-first, offline-first experience focused and reliable.

---

## Completed Milestones (Current Release)
- **Core Personal Finance & Protection:** 7-step Onboarding, Home Dashboard, Activity (Income / Expense / Account Transfers / Multi-Wallet Balances), Protection Center (Emergency Fund, Risk Simulator with Snapshot Comparison, Insurance Vault), Assets & Liabilities, Bilingual i18n (EN / MY), 43 ISO Currencies, Dark/Light/System themes.
- **Priority 1 (Production Readiness):** Local Persistence & Auto-Hydration (App Sandbox + Android Keystore / iOS Keychain), Native Mobile Encrypted Backup & Restore (`.lgb.json`), Biometric Unlock (Face ID / Fingerprint) with PIN fallback.
- **Priority 2 (Daily Usability & Planning):** Monthly / Period Filter, 6-Month Cash Flow Trend & Category Breakdown Charts, Monthly Category Budgets & Alerts, Recurring Transactions with one-tap posting, Privacy-safe Offline Local Notifications.
- **Selected Priority 3 & 4 Deliverables:** Debt Payoff Planner (Avalanche vs Snowball), Custom Savings Goals with Top-up & Monthly Target guidance, UTF-8 CSV & Printable PDF Financial Statement Export.
- **Security Hardening:** At-Rest Vault Encryption, PBKDF2-SHA256 + CSPRNG salt PIN hashing with persisted lockout state across restarts, cross-platform XChaCha20-Poly1305 backup cryptography (`universalCrypto.ts`), optional Zero-Knowledge Google Drive Backup, and temporary export cache cleanup (`tempFileCleaner.ts`).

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

### 3. Multi-Currency Unified Net Worth (Offline Manual Exchange Rates)
- **Goal:** Support households holding balances across multiple currencies (e.g., `MMK`, `USD`, `THB`, `SGD`) simultaneously.
- **Deliverables:**
  - User-defined offline exchange rate table (`exchangeRates` persisted locally, zero forced external API calls).
  - Unified Net Worth & Cash Flow summary converted into the user's primary display currency with transparent rate timestamps.

### 4. Encrypted Receipt & Policy Document Attachments
- **Goal:** Attach local photos/PDFs of KBZPay/WavePay transfer slips, bills, and insurance policy documents directly to transactions and policies.
- **Deliverables:** Local sandboxed attachment storage (`expo-image-picker` / `expo-document-picker`) with optional inclusion in encrypted backups.

### 5. Native SQLCipher Production Binding & Deferred Cloud Sync (Phase 8)
- **Native SQLCipher Production Build:** Bind `OpSqliteEncryptedAdapter` + `SecureKeyManager` in EAS custom dev-client / release builds for full database-level AES-256 SQLCipher encryption alongside Keystore/Keychain DEK management.
- **Optional Cloud Sync (Deferred Phase 8):** End-to-end encrypted opt-in sync (see `infra/future-cloud/README.md`) while keeping 100% offline/local-only usage as the default.
