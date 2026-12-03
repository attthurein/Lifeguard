import type { DatabaseAdapter } from '../connection/types';

export type LiabilityType =
  | 'personal_loan'
  | 'housing_loan'
  | 'vehicle_loan'
  | 'credit_card'
  | 'business_loan'
  | 'other';

export interface LiabilityRecord {
  id: string;
  household_id: string;
  name: string;
  liability_type: LiabilityType;
  outstanding_minor: number;
  currency_code: string;
  monthly_payment_minor: number;
  interest_rate_decimal: string | null;
  next_due_date: string | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export class LiabilityRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  createLiability(input: {
    id: string;
    householdId: string;
    name: string;
    liabilityType: LiabilityType;
    outstandingMinor: number;
    currencyCode: string;
    monthlyPaymentMinor: number;
    interestRateDecimal?: string | null;
    nextDueDate?: string | null;
    notes?: string | null;
  }): LiabilityRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO liabilities
       (id, household_id, name, liability_type, outstanding_minor, currency_code, monthly_payment_minor, interest_rate_decimal, next_due_date, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.name,
        input.liabilityType,
        input.outstandingMinor,
        input.currencyCode,
        input.monthlyPaymentMinor,
        input.interestRateDecimal ?? null,
        input.nextDueDate ?? null,
        input.notes ?? null,
        now,
        now,
      ]
    );
    return this.db.execute<LiabilityRecord>('SELECT * FROM liabilities WHERE id = ?', [input.id])
      .rows[0]!;
  }

  listLiabilities(householdId: string): LiabilityRecord[] {
    return this.db.execute<LiabilityRecord>(
      'SELECT * FROM liabilities WHERE household_id = ? ORDER BY created_at DESC',
      [householdId]
    ).rows;
  }
}
