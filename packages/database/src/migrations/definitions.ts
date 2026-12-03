import type { Migration } from '../connection/types';

export const CORE_MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: '0001_initial_core',
    sql: `
      CREATE TABLE app_settings (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        setting_key TEXT NOT NULL UNIQUE CHECK (length(setting_key) > 0),
        setting_value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE user_profiles (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        display_name TEXT NOT NULL CHECK (length(display_name) > 0),
        date_of_birth TEXT NULL,
        country_code TEXT NULL,
        preferred_currency TEXT NOT NULL CHECK (length(preferred_currency) = 3),
        preferred_language TEXT NOT NULL CHECK (preferred_language IN ('en', 'my')),
        timezone TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    name: '0002_currency',
    sql: `
      CREATE TABLE currencies (
        code TEXT PRIMARY KEY CHECK (length(code) = 3),
        name TEXT NOT NULL CHECK (length(name) > 0),
        symbol TEXT NOT NULL CHECK (length(symbol) > 0),
        minor_unit_exponent INTEGER NOT NULL CHECK (minor_unit_exponent BETWEEN 0 AND 4),
        default_display_decimals INTEGER NOT NULL CHECK (default_display_decimals BETWEEN 0 AND 4),
        is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
      );

      CREATE TABLE exchange_rates (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        base_currency TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        target_currency TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        rate_decimal TEXT NOT NULL CHECK (length(rate_decimal) > 0),
        rate_date TEXT NOT NULL,
        rate_source TEXT NOT NULL,
        is_user_entered INTEGER NOT NULL DEFAULT 1 CHECK (is_user_entered IN (0, 1)),
        created_at TEXT NOT NULL,
        CHECK (base_currency <> target_currency)
      );

      CREATE INDEX idx_exchange_rates_pair_date
        ON exchange_rates(base_currency, target_currency, rate_date);
    `,
  },
  {
    version: 3,
    name: '0003_household',
    sql: `
      CREATE TABLE households (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        name TEXT NOT NULL CHECK (length(name) > 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE household_members (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        display_name TEXT NOT NULL CHECK (length(display_name) > 0),
        relationship TEXT NOT NULL CHECK (relationship IN ('self', 'spouse', 'child', 'parent', 'sibling', 'other')),
        is_dependent INTEGER NOT NULL DEFAULT 0 CHECK (is_dependent IN (0, 1)),
        monthly_support_minor INTEGER NULL CHECK (monthly_support_minor IS NULL OR monthly_support_minor >= 0),
        currency_code TEXT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        notes TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX idx_household_members_household
        ON household_members(household_id);
    `,
  },
  {
    version: 4,
    name: '0004_income',
    sql: `
      CREATE TABLE income_sources (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        name TEXT NOT NULL CHECK (length(name) > 0),
        income_type TEXT NOT NULL CHECK (income_type IN ('salary', 'business', 'freelance', 'rental', 'passive', 'pension', 'other')),
        amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'quarterly', 'yearly', 'irregular')),
        start_date TEXT NULL,
        end_date TEXT NULL,
        is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        notes TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE income_transactions (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        income_source_id TEXT NULL REFERENCES income_sources(id) ON DELETE SET NULL,
        description TEXT NOT NULL CHECK (length(description) > 0),
        amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        transaction_date TEXT NOT NULL,
        notes TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX idx_income_sources_household
        ON income_sources(household_id);

      CREATE INDEX idx_income_transactions_household_date
        ON income_transactions(household_id, transaction_date);
    `,
  },
  {
    version: 5,
    name: '0005_expenses',
    sql: `
      CREATE TABLE expense_categories (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NULL REFERENCES households(id) ON DELETE RESTRICT,
        name TEXT NOT NULL CHECK (length(name) > 0),
        icon TEXT NULL,
        category_type TEXT NOT NULL CHECK (category_type IN ('essential', 'discretionary')),
        is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
        is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE recurring_rules (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        rule_type TEXT NOT NULL CHECK (rule_type IN ('income', 'expense')),
        linked_entity_id TEXT NOT NULL CHECK (length(linked_entity_id) > 0),
        amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'quarterly', 'yearly', 'irregular')),
        interval_value INTEGER NOT NULL DEFAULT 1 CHECK (interval_value > 0),
        start_date TEXT NOT NULL,
        end_date TEXT NULL,
        next_occurrence_date TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE expenses (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        category_id TEXT NULL REFERENCES expense_categories(id) ON DELETE SET NULL,
        description TEXT NOT NULL CHECK (length(description) > 0),
        amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        expense_date TEXT NOT NULL,
        expense_type TEXT NOT NULL CHECK (expense_type IN ('essential', 'discretionary')),
        recurring_rule_id TEXT NULL REFERENCES recurring_rules(id) ON DELETE SET NULL,
        occurrence_key TEXT NULL UNIQUE,
        notes TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX idx_expenses_household_date
        ON expenses(household_id, expense_date);

      CREATE INDEX idx_expenses_category
        ON expenses(category_id);

      CREATE INDEX idx_recurring_next_occurrence
        ON recurring_rules(is_active, next_occurrence_date);
    `,
  },
  {
    version: 6,
    name: '0006_assets_liabilities',
    sql: `
      CREATE TABLE assets (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        name TEXT NOT NULL CHECK (length(name) > 0),
        asset_type TEXT NOT NULL CHECK (asset_type IN ('cash', 'bank_savings', 'fixed_deposit', 'property', 'vehicle', 'business', 'investment', 'other')),
        estimated_value_minor INTEGER NOT NULL CHECK (estimated_value_minor >= 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        liquidity_type TEXT NOT NULL CHECK (liquidity_type IN ('liquid', 'semi_liquid', 'illiquid')),
        estimated_sale_minor INTEGER NULL CHECK (estimated_sale_minor IS NULL OR estimated_sale_minor >= 0),
        valuation_date TEXT NULL,
        notes TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE liabilities (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        name TEXT NOT NULL CHECK (length(name) > 0),
        liability_type TEXT NOT NULL CHECK (liability_type IN ('personal_loan', 'housing_loan', 'vehicle_loan', 'credit_card', 'business_loan', 'other')),
        outstanding_minor INTEGER NOT NULL CHECK (outstanding_minor >= 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        monthly_payment_minor INTEGER NOT NULL CHECK (monthly_payment_minor >= 0),
        interest_rate_decimal TEXT NULL,
        next_due_date TEXT NULL,
        start_date TEXT NULL,
        end_date TEXT NULL,
        notes TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX idx_assets_household
        ON assets(household_id);

      CREATE INDEX idx_liabilities_household
        ON liabilities(household_id);
    `,
  },
  {
    version: 7,
    name: '0007_protection',
    sql: `
      CREATE TABLE emergency_fund_settings (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL UNIQUE REFERENCES households(id) ON DELETE RESTRICT,
        target_months INTEGER NOT NULL CHECK (target_months > 0),
        target_currency TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        manual_target_minor INTEGER NULL CHECK (manual_target_minor IS NULL OR manual_target_minor > 0),
        include_only_essential INTEGER NOT NULL DEFAULT 1 CHECK (include_only_essential IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE insurance_policies (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        provider_name TEXT NOT NULL CHECK (length(provider_name) > 0),
        policy_name TEXT NOT NULL CHECK (length(policy_name) > 0),
        coverage_type TEXT NOT NULL CHECK (coverage_type IN ('life', 'health', 'disability', 'critical_illness', 'accident', 'property', 'other')),
        coverage_amount_minor INTEGER NOT NULL CHECK (coverage_amount_minor > 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        premium_minor INTEGER NOT NULL CHECK (premium_minor >= 0),
        premium_frequency TEXT NOT NULL CHECK (premium_frequency IN ('weekly', 'biweekly', 'monthly', 'quarterly', 'yearly', 'irregular')),
        start_date TEXT NULL,
        expiry_date TEXT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
        notes TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX idx_insurance_household
        ON insurance_policies(household_id);
    `,
  },
  {
    version: 8,
    name: '0008_scenarios',
    sql: `
      CREATE TABLE financial_scenarios (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        household_id TEXT NOT NULL REFERENCES households(id) ON DELETE RESTRICT,
        scenario_type TEXT NOT NULL CHECK (scenario_type IN ('job_loss', 'temporary_inability_to_work', 'permanent_disability', 'income_reduction', 'medical_emergency', 'breadwinner_loss', 'custom')),
        title TEXT NOT NULL CHECK (length(title) > 0),
        income_reduction_pct INTEGER NOT NULL CHECK (income_reduction_pct BETWEEN 0 AND 100),
        duration_months INTEGER NOT NULL CHECK (duration_months > 0),
        one_time_cost_minor INTEGER NOT NULL DEFAULT 0 CHECK (one_time_cost_minor >= 0),
        currency_code TEXT NOT NULL REFERENCES currencies(code) ON DELETE RESTRICT,
        assumptions_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE scenario_results (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        scenario_id TEXT NOT NULL REFERENCES financial_scenarios(id) ON DELETE RESTRICT,
        calculation_version TEXT NOT NULL CHECK (length(calculation_version) > 0),
        calculated_at TEXT NOT NULL,
        monthly_income_minor INTEGER NOT NULL,
        monthly_expenses_minor INTEGER NOT NULL,
        available_savings_minor INTEGER NOT NULL,
        estimated_runway_months TEXT NULL,
        funding_gap_minor INTEGER NOT NULL CHECK (funding_gap_minor >= 0),
        results_json TEXT NOT NULL,
        assumptions_snapshot_json TEXT NOT NULL
      );

      CREATE INDEX idx_scenarios_household
        ON financial_scenarios(household_id);

      CREATE INDEX idx_scenario_results_scenario
        ON scenario_results(scenario_id, calculated_at);
    `,
  },
  {
    version: 9,
    name: '0009_audit_logs',
    sql: `
      CREATE TABLE audit_logs (
        id TEXT PRIMARY KEY CHECK (length(id) > 0),
        entity_type TEXT NOT NULL CHECK (length(entity_type) > 0),
        entity_id TEXT NOT NULL CHECK (length(entity_id) > 0),
        action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete')),
        changed_at TEXT NOT NULL,
        change_summary TEXT NULL
      );

      CREATE INDEX idx_audit_logs_entity
        ON audit_logs(entity_type, entity_id);
    `,
  },
] as const;

export const LATEST_SCHEMA_VERSION = 9 as const;
