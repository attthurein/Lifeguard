import type { RecurrenceFrequency } from '@lifeguard/contracts';
import type { DatabaseAdapter } from '../connection/types';

export interface EmergencyFundSettingsRecord {
  id: string;
  household_id: string;
  target_months: number;
  target_currency: string;
  manual_target_minor: number | null;
  include_only_essential: number;
  created_at: string;
  updated_at: string;
}

export interface InsurancePolicyRecord {
  id: string;
  household_id: string;
  provider_name: string;
  policy_name: string;
  coverage_type: 'life' | 'health' | 'disability' | 'critical_illness' | 'accident' | 'property' | 'other';
  coverage_amount_minor: number;
  currency_code: string;
  premium_minor: number;
  premium_frequency: RecurrenceFrequency;
  start_date: string | null;
  expiry_date: string | null;
  status: 'active' | 'expired' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export class ProtectionRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  upsertEmergencyFundSettings(input: {
    id: string;
    householdId: string;
    targetMonths: number;
    targetCurrency: string;
    manualTargetMinor?: number | null;
    includeOnlyEssential?: boolean;
  }): EmergencyFundSettingsRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO emergency_fund_settings
       (id, household_id, target_months, target_currency, manual_target_minor, include_only_essential, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(household_id) DO UPDATE SET
         target_months = excluded.target_months,
         target_currency = excluded.target_currency,
         manual_target_minor = excluded.manual_target_minor,
         include_only_essential = excluded.include_only_essential,
         updated_at = excluded.updated_at`,
      [
        input.id,
        input.householdId,
        input.targetMonths,
        input.targetCurrency,
        input.manualTargetMinor ?? null,
        input.includeOnlyEssential === false ? 0 : 1,
        now,
        now,
      ]
    );
    return this.getEmergencyFundSettings(input.householdId)!;
  }

  getEmergencyFundSettings(householdId: string): EmergencyFundSettingsRecord | null {
    return (
      this.db.execute<EmergencyFundSettingsRecord>(
        'SELECT * FROM emergency_fund_settings WHERE household_id = ?',
        [householdId]
      ).rows[0] ?? null
    );
  }

  createPolicy(input: {
    id: string;
    householdId: string;
    providerName: string;
    policyName: string;
    coverageType: InsurancePolicyRecord['coverage_type'];
    coverageAmountMinor: number;
    currencyCode: string;
    premiumMinor: number;
    premiumFrequency: RecurrenceFrequency;
    expiryDate?: string | null;
    notes?: string | null;
  }): InsurancePolicyRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO insurance_policies
       (id, household_id, provider_name, policy_name, coverage_type, coverage_amount_minor, currency_code, premium_minor, premium_frequency, expiry_date, status, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.providerName,
        input.policyName,
        input.coverageType,
        input.coverageAmountMinor,
        input.currencyCode,
        input.premiumMinor,
        input.premiumFrequency,
        input.expiryDate ?? null,
        input.notes ?? null,
        now,
        now,
      ]
    );
    return this.db.execute<InsurancePolicyRecord>(
      'SELECT * FROM insurance_policies WHERE id = ?',
      [input.id]
    ).rows[0]!;
  }

  listPolicies(householdId: string): InsurancePolicyRecord[] {
    return this.db.execute<InsurancePolicyRecord>(
      'SELECT * FROM insurance_policies WHERE household_id = ? ORDER BY created_at DESC',
      [householdId]
    ).rows;
  }
}
