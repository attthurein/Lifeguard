# Lifeguard Finance — Features & Functions Reference

This document details every implemented screen, workflow, UI component, state store action, and calculation engine currently live in **Lifeguard Finance**.

---

## 1. Navigation & App Shell

- **Root Layout (`apps/mobile/app/_layout.tsx`):**
  - Wraps the app in `SafeAreaProvider`, `ThemeProvider`, `AppLockGate`, and `ToastBanner`.
  - Automatically syncs theme mode (`dark`, `light`, `system`) and active language (`en`, `my`).
- **Bottom Tab Navigation (`apps/mobile/app/(tabs)/_layout.tsx`):**
  - 5 main tabs: **Home**, **Activity**, **Protection**, **Assets**, **Profile**.
  - Tab bar height (`76px`) and label line-height (`18px`) tuned so Myanmar Unicode labels never clip.
- **Fixed Sticky Top Headers (`apps/mobile/src/components/ScreenContainer.tsx`):**
  - Every tab renders a fixed top header bar above its scrollable content so users always know which screen they are on while scrolling.
  - On **Protection**, the `Emergency | Simulator | Insurance` segmented tab bar is also pinned inside the sticky header.

---

## 2. Onboarding Flow (`apps/mobile/app/onboarding.tsx`)

7-step guided first-run setup (re-accessible anytime from Settings → *Preview & Setup Tools*):
1. **Welcome:** Brand lockup, tagline, and *Get Started*.
2. **Protection Goals:** Highlights income interruption, medical emergencies, and family protection.
3. **Personal Profile:** Display name + **Searchable ISO 4217 Currency Dropdown** (43 standard currencies).
4. **Household:** Household name and number of dependents.
5. **Primary Income:** **Income Source Dropdown** (`Salary`, `Business`, `Freelance`, `Rental`, `Passive Income`, `Pension`, `Other`), **Received Into Account Dropdown** (`Bank`, `Cash`, `KBZPay`, `WavePay`, `Other`), and monthly amount.
6. **Essential Expenses & Emergency Savings:** Initial monthly essential expenses and current liquid emergency savings.
7. **Privacy Promise:** Explains local-first encrypted storage and finishes setup into the Home dashboard.

---

## 3. Home / Financial Overview (`apps/mobile/app/(tabs)/index.tsx`)

- **Sticky Header:** Personalized greeting + *Financial Overview* + **Hide / Show Financial Amounts** eye toggle.
- **Hero Total Net Worth Card:** Displays `Total Assets − Total Liabilities`, plus breakdown of Total Assets and Total Liabilities.
- **Monthly Cash Flow Card:** Visual `IncomeExpenseBar` comparing Monthly Income vs. Monthly Expenses and Net Monthly Cash Flow.
- **Financial Protection / Emergency Fund Card:** Displays current coverage in months, target months, progress bar, funding gap, and color-coded status badge.
- **Quick Actions:** One-tap shortcuts to Add Income, Add Expense, Emergency Fund, and Assets.
- **Recent Activity:** Latest transactions with link to full Activity screen.
- **Offline Privacy Indicator:** Confirms local device-only storage.

---

## 4. Activity / Transactions (`apps/mobile/app/(tabs)/activity.tsx`)

### 4.1 Monthly Cash Flow & Account Balances
- **Net Monthly Cash Flow Card:** Exact `BigInt` net cash flow + `IncomeExpenseBar`.
- **Accounts & Wallets 2-Column Grid:**
  - Displays live net balance for every account (`Cash`, `Bank`, `KBZPay (KPay)`, `WavePay`, `Other Wallet`, plus any user-created custom wallets).
  - Calculated via `calculateAccountBalances()` (`apps/mobile/src/utils/accounts.ts`) using exact `BigInt` arithmetic: `income − expense + transfersIn − transfersOut`.
  - Tapping any wallet card filters the transaction list to that account; tapping again clears the filter.

### 4.2 Income, Expense & Account Transfers
- **Add / Edit Income & Expense (`BottomSheetModal`):**
  - **Received Into / Paid From Account** (`SelectDropdown`, floating downward overlay, mutually exclusive).
  - **Category** (`SelectDropdown` with category icons; automatically sets default `Essential` / `Discretionary` for expense categories).
  - **Source / Description**, **Amount**, **Date (`DateField` — type or fixed 6-row Calendar picker)**, and **Essential / Discretionary** toggle (for expenses).
  - Every Income & Expense row includes **Edit (`Pencil`)** and **Delete (`Trash2` with `ConfirmDialog`)** actions.
- **Account-to-Account Transfer (`BottomSheetModal`):**
  - Transfers funds between accounts (e.g. `Bank → Cash` ATM withdrawal or `Bank → KPay` top-up).
  - **Does NOT distort Monthly Income or Monthly Expenses** — updates only the respective account balances.
  - Validates `From Account !== To Account` and positive amount; supports optional Note, Date, Edit, and Delete.

### 4.3 Search, Period Filtering & Analytics
- **Monthly / Period Filter:** Filter transactions and cash flow summaries by month or period.
- **Live Search Bar:** Searches across title/description, category, account name, transfer route/note, and date.
- **Type Filter Pills:** `All`, `Income`, `Expenses`, `Transfer`.
- **Category Filter Dropdown:** Compact `SelectDropdown` with `All Categories` and all active categories.
- **Analytics Charts (`AnalyticsChartsCard.tsx`):** 6-Month Cash Flow Trend and Category Breakdown visual charts.

### 4.4 Budgets & Recurring Transactions
- **Monthly Category Budgets (`BudgetSection.tsx`):** Set per-category monthly spending limits with live progress tracking and threshold alerts.
- **Recurring Transactions (`RecurringSection.tsx`):** Define recurring income or expenses (e.g., rent, salary, bills) with one-tap posting into Activity.

---

## 5. Protection Module (`apps/mobile/app/(tabs)/protection.tsx`)

Three sub-tabs pinned in the sticky header (`ProtectionTabs.tsx`):

### 5.1 Emergency Fund Calculator (`EmergencyFundView.tsx`)
- **Overview Card:** Prominent coverage duration (`X.X months`), 5-tier status badge (`Critical`, `Low`, `Moderate`, `Good`, `Excellent`), progress bar, Current Emergency Savings, Monthly Essential Expenses, Emergency Fund Target, Remaining Funding Gap, and **Update Savings & Goal** button.
- **Target Duration Presets:** 1-tap quick presets (`3`, `6`, `9`, `12` months) for instant live updates.
- **Update Savings & Goal Modal (`BottomSheetModal`):** Pre-filled modal to update liquid emergency savings and custom target months (`1–36`), keeping the main dashboard clutter-free.
- **Calculation Transparency Card:** Explicitly lists formulas and assumptions.

### 5.2 What-If Financial Risk Simulator (`RiskSimulatorView.tsx`)
- **2×2 Scenario Preset Grid:** `Job Loss`, `Medical Emergency`, `Breadwinner Loss`, `Reduced Income`.
- **Estimated Financial Runway Card (Pinned at Top):**
  - Shows estimated runway (`X.X months` or `Sustainable`), active scenario summary, Monthly Deficit, Current Savings, One-Time Cost, Expected Protection Payout, and Scenario Funding Gap.
  - **Monthly Savings Runway Timeline:** Visual month-by-month bar chart (`M1–M12`) showing covered vs. exhausted months and exact exhaustion callout.
- **Adjust Inputs Modal (`BottomSheetModal`):**
  - Contains a **Live Preview Bar** at the top of the modal (Runway + Funding Gap updating live as inputs change) plus 3 grouped sections: `Income & Duration` (`-25%/-50%/-75%/-100%` quick steps + custom inputs), `Emergency Expenses` (one-time cost), and `Insurance & Other Protection` (expected payout).
- **Saved Snapshots & Side-by-Side Compare:** Save scenario estimates, view details, delete snapshots, or select any 2 snapshots to compare side-by-side.

### 5.3 Insurance & Protection Policies (`InsuranceView.tsx`)
- **Summary Cards:** Total Coverage, Active Policies count, Annualized Premium, and Next Expiry / Renewal date.
- **Policy List:** Displays dynamic status badges (`Active`, `Expiring Soon`, `Expired`, `Pending`), coverage type, provider, coverage amount, and expiry date.
- **Full CRUD Modals:** Add Policy, Edit Policy, Policy Details view, and Delete confirmation (supports Provider, Policy Name, Policy Number, Type, Coverage Amount, Premium, Payment Frequency `Monthly/Quarterly/Yearly`, Start Date, Expiry Date, Beneficiary, and Notes).

---

## 6. Assets & Liabilities (`apps/mobile/app/(tabs)/assets.tsx`)

- **Net Worth & Debt Hero Card:** Estimated Net Worth, Total Assets, Total Liabilities, Monthly Debt Payments, and Debt-to-Income Ratio.
- **Asset Allocation Card:** Stacked horizontal bar + percentage breakdown by `Liquid`, `Semi-Liquid`, and `Illiquid` liquidity tiers.
- **Asset & Liability Categories (`apps/mobile/src/utils/assetCategories.ts`):**
  - **Asset Categories (with Auto-Liquidity):**
    - `Cash & Bank Savings` → auto `Liquid`
    - `Gold & Jewelry`, `Fixed Deposit / Investments` → auto `Semi-Liquid`
    - `Property / Real Estate`, `Vehicle`, `Business Equity`, `Other Asset` → auto `Illiquid`
    - Users can still manually override Liquidity if desired.
  - **Liability Categories:** `Housing / Mortgage Loan`, `Vehicle Loan`, `Credit Card / PayLater`, `Personal / Family Loan`, `Business Loan`, `Other Debt`.
- **Full CRUD:** Grouped asset list (by liquidity) and liability list, each with category icon, Edit (`Pencil`), and Delete (`ConfirmDialog`).
- **Debt Payoff Planner (`DebtPayoffPlannerCard.tsx`):** Compares **Avalanche** (highest interest first) vs. **Snowball** (smallest balance first) payoff strategies across active liabilities.
- **Custom Savings Goals (`SavingsGoalsSection.tsx`):** Create target savings goals with one-tap top-ups, progress tracking, and monthly target guidance.

---

## 7. Profile & Settings (`apps/mobile/app/(tabs)/profile.tsx`)

Organized into clean grouped sections:
- **Profile Header Card:** Display name, household name, dependents count, and Edit Profile modal.
- **GENERAL:**
  - **Language:** Picker modal (`English (US)` / `မြန်မာ (Myanmar Unicode)`).
  - **Manage Categories:** View system categories and add/delete custom Income & Expense categories.
  - **Manage Accounts / Wallets:** View system wallets (`Cash`, `Bank`, `KBZPay`, `WavePay`, `Other`) and add/delete custom accounts.
  - **Default Currency:** Searchable **ISO 4217** currency picker (43 currencies searchable by code, name, or symbol).
  - **Hide Financial Amounts:** Global privacy mask toggle (`••••••`).
- **APPEARANCE:** Theme picker modal (`Dark`, `Light`, `System`).
- **SECURITY & PRIVACY:**
  - App Lock PIN setup (`4–8` digits, PBKDF2-SHA256 hashed with persisted lockout throttling), immediate lock, and disable PIN.
  - **Biometric Unlock (`biometricAuth.ts`):** Face ID / Fingerprint unlock with PIN fallback.
  - **Privacy-Safe Local Notifications (`localNotifications.ts`):** Offline reminders without exposing sensitive financial amounts.
- **DATA MANAGEMENT:**
  - **Local Persistence & Auto-Hydration (`localPersistence.ts`):** Automatic encrypted local persistence across app restarts.
  - **Encrypted Local Backup & Restore (`backupFileService.ts`, `webBackupService.ts`):** Password-protected `.lgb.json` export and restore via file picker (with optional manual JSON paste fallback).
  - **Zero-Knowledge Google Drive Backup (`GoogleDriveBackupModal.tsx`, `googleDriveBackup.ts`):** Optional client-side encrypted backup uploads where Google Drive never sees plaintext financial data.
  - **Financial Statement Export (`reportExport.ts`):** UTF-8 CSV and printable PDF financial report export.
- **DANGER ZONE:** Permanent local data wipe requiring explicit `DELETE` confirmation.
- **PREVIEW & SETUP TOOLS:** Re-open Onboarding Setup & Load Sample Myanmar Household Test Data.

---

## 8. Reusable UI Components (`apps/mobile/src/components/`)

| Component | Purpose |
| --- | --- |
| `ScreenContainer.tsx` | Safe-area layout container (`maxWidth: 680`) with optional fixed sticky `header`. |
| `Card.tsx` | Themed card surface with optional `elevated` style. |
| `BottomSheetModal.tsx` | Smooth bottom sheet modal with backdrop dismiss and scrollable body. |
| `SelectDropdown.tsx` | Floating downward overlay dropdown with icons, mutually exclusive control, optional live search (`searchable`), clear button, and `inline` mode. |
| `DateField.tsx` | Dual-mode date input (direct `YYYY-MM-DD` typing + fixed 6-row calendar modal with month & year `<< < > >>` navigation and `Yesterday`/`Today` shortcuts). |
| `FormInput.tsx` | Accessible 48px form field with label, placeholder, and inline validation error. |
| `PrimaryButton.tsx` | Primary, secondary, and ghost button variants with centered 14px typography. |
| `MoneyAmount.tsx` | Tabular-nums exact `BigInt` currency formatter honoring privacy masking (`••••••`). |
| `IncomeExpenseBar.tsx` | Proportional visual comparison bar for Income vs. Expenses. |
| `ProgressBar.tsx` | Clamped visual progress indicator for Emergency Fund coverage. |
| `CategoryIcon.tsx` | Unified Lucide icon mapper for categories, wallets, assets, and liabilities. |
| `ConfirmDialog.tsx` | Confirmation dialog for destructive delete actions. |
| `ToastBanner.tsx` | Transient feedback banner (`success`, `info`, `error`). |
| `AppLockGate.tsx` | PIN unlock screen with salted hashing and exponential lockout throttling. |
| `OfflineIndicator.tsx` | Local-first privacy assurance notice. |
| `BrandLogo.tsx` / `BrandLoader.tsx` | Custom Lifeguard brand mark and loading overlay. |

---

## 9. State Stores (`apps/mobile/src/store/`)

- **`useFinancialStore.ts`:**
  - State: `onboardingCompleted`, `displayName`, `countryCode`, `householdName`, `dependentsCount`, `currencyCode`, `emergencyTargetMonths`, `incomes`, `expenses`, `transfers`, `assets`, `liabilities`, `policies`, `savedScenarios`, `categories`, `accounts`.
  - Actions: `completeOnboarding`, `setCurrencyCode`, `setEmergencyTargetMonths`, `addIncome`, `updateIncome`, `removeIncome`, `addExpense`, `updateExpense`, `removeExpense`, `addTransfer`, `updateTransfer`, `removeTransfer`, `upsertEmergencySavings`, `addAsset`, `updateAsset`, `removeAsset`, `addLiability`, `updateLiability`, `removeLiability`, `addPolicy`, `updatePolicy`, `removePolicy`, `saveScenarioSnapshot`, `removeScenarioSnapshot`, `addCustomCategory`, `removeCustomCategory`, `addCustomAccount`, `removeCustomAccount`, `loadSampleTestData`, `exportSnapshotJson`, `importSnapshotJson`, `resetOnboarding`, `clearAllFinancialData`.
- **`useAppStore.ts`:**
  - State: `themeMode`, `language`, `hideFinancialAmounts`, `appLockEnabled`, `isLocked`, `pinSaltHex`, `pinHashHex`, `failedPinAttempts`, `lockoutUntilMs`, `lastBackupAt`, `toast`.
