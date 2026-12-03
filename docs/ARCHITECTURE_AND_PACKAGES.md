# Lifeguard Finance — Architecture & Packages

## 1. Monorepo Layout

Lifeguard Finance is a **pnpm + Turborepo** TypeScript monorepo:

```text
Lifeguard/
├── .github/workflows/ci.yml    # GitHub Actions CI (typecheck, unit tests, prod audit)
├── apps/
│   └── mobile/                 # Expo Router React Native app (Android, iOS, Web preview)
├── packages/
│   ├── design-tokens/          # Dark Navy & Light color tokens, spacing, radius, typography
│   ├── contracts/              # Shared Zod schemas & TypeScript enums (ISO 4217, liquidity, etc.)
│   ├── calculations/           # Pure BigInt financial calculation engine & test fixtures
│   └── database/               # SQLite 18-table schema, 9 migrations, seeds & typed repositories
├── docs/                       # Project documentation, security governance, brand guidelines
└── infra/future-cloud/         # Placeholder for optional future encrypted sync (not active)
```

---

## 2. Package Responsibilities

### `@lifeguard/design-tokens` (`packages/design-tokens`)
- Defines the **Premium Minimal Fintech** Dark Navy palette (`#101827`, `#172338`, `#243650`, `#2B405D`, `#73A9FF`, `#38D9A9`, `#FFB454`, `#FF647C`, `#F8FAFC`, `#A9BDD9`, `#8194B2`, `#354966`) and harmonized Light palette.
- Provides spacing scale, border radii, touch-target minimums (`48px`), and tabular-numeric typography tokens.
- Mobile `ThemeProvider.tsx` automatically applies Myanmar-aware line-heights (`1.75x–1.85x`) when `language === 'my'`.

### `@lifeguard/contracts` (`packages/contracts`)
- Zod validation schemas and canonical TypeScript types:
  - `SupportedCurrencyCode` (43 **ISO 4217** currency codes)
  - `ThemeMode`, `LanguageCode`
  - `LiquidityType` (`liquid`, `semi_liquid`, `illiquid`)
  - `ExpenseType` (`essential`, `discretionary`)
  - `IncomeType`, `RecurrenceFrequency`, `ScenarioType`
  - Monetary amount validation schemas (`money.schema.ts`).

### `@lifeguard/calculations` (`packages/calculations`)
Pure, deterministic TypeScript calculation modules using **exact `BigInt` minor units** (zero floating-point arithmetic):
- **`money/`:** BigInt scaling, safe addition/subtraction, percentage & ratio helpers.
- **`cashflow/` (`calculateNetCashflow`):** Monthly income, essential expenses, discretionary expenses, total expenses, and net monthly cash flow.
- **`emergency-fund/` (`calculateEmergencyFund`):** Coverage duration in months, target amount (`essentialExpenses × targetMonths`), remaining funding gap, and completion percentage.
- **`assets/` (`calculateNetWorth`):** Total assets grouped by liquidity (`liquid`, `semi_liquid`, `illiquid`), total liabilities, estimated net worth, monthly debt service, and debt-to-income ratio.
- **`risk-simulation/` (`runRiskSimulation`):** Simulates income drop %, duration, one-time emergency cost, and optional protection payout against liquid savings, producing estimated financial runway, monthly deficit, funding gap, month-by-month depletion timeline, and calculation assumptions.

### `@lifeguard/database` (`packages/database`)
- **9 Versioned SQLite Migrations (`0001`–`0009`):** 18 normalized tables with foreign keys, `CHECK` constraints, and composite indexes (users, households, currencies, exchange_rates, income_sources, expenses, expense_categories, assets, liabilities, emergency_fund_goals, risk_scenarios, insurance_policies, app_settings, etc.).
- **Seeds:**
  - `currencies.seed.ts`: 43 ISO 4217 currencies with accurate `minorUnitExponent` (`0`, `2`, or `3`) and `defaultDisplayDecimals` (e.g. `MMK` stored with exponent `2` and displayed with `0` decimals).
  - `expense-categories.seed.ts`: Default system expense categories.
- **Repositories:** 9 typed repository classes tested against real SQLite (`node:sqlite` 3.47.2) via `NodeSqliteAdapter`.

---

## 3. Exact `BigInt` Monetary & ISO 4217 Model

- Every monetary value is stored and computed as a `BigInt` in minor units (`amountMinor: bigint`).
- Example (`MMK`): `minorUnitExponent = 2`, `defaultDisplayDecimals = 0` → `1,500,000 MMK` is stored as `150_000_000n` and displayed as `1,500,000 MMK`.
- Example (`JPY`, `KRW`, `VND`): `minorUnitExponent = 0`, `defaultDisplayDecimals = 0`.
- Example (`KWD`, `BHD`, `OMR`): `minorUnitExponent = 3`, `defaultDisplayDecimals = 3`.
- Helpers in `apps/mobile/src/utils/formatMoney.ts`:
  - `parseDisplayAmountToMinor(input, currencyCode)` — exact string-based parsing without `parseFloat`.
  - `formatMinorAmount(amountMinor, currencyCode, options)` — comma-grouped formatting + privacy masking (`••••••`).
  - `minorAmountToInputString(amountMinor, currencyCode)` — exact pre-fill string for edit forms.

---

## 4. Automated Verification

All 5 packages are verified via Turborepo:
- `pnpm run typecheck` — Strict TypeScript (`tsc --noEmit`) across all 5 packages.
- `pnpm run test` — Vitest suite (**39 unit tests** across 16 test files):
  - `@lifeguard/design-tokens`: 3 tests (1 file — palette & contrast tokens).
  - `@lifeguard/contracts`: 2 tests (1 file — Zod enum & monetary schema validation).
  - `@lifeguard/calculations`: 6 tests (2 files — shared scenario fixtures + edge cases).
  - `@lifeguard/database`: 5 tests (4 files — real SQLite migrations, constraints, repositories).
  - `@lifeguard/mobile`: 23 tests (8 files — EN/MY i18n 100% key parity, MVP financial snapshot, Priority 1 persistence/biometrics, Priority 2 budgets/analytics/recurring/notifications, debt payoff & savings goals/report export, security log sanitization, encrypted backup/restore & tamper rejection, and security hardening with PBKDF2-SHA256 PIN lockout, cross-platform XChaCha20-Poly1305 & zero-knowledge Drive backup).
