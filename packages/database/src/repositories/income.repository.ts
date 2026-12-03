import type { IncomeType, RecurrenceFrequency } from '@lifeguard/contracts';
import type { DatabaseAdapter } from '../connection/types';

export interface IncomeSourceRecord {
  id: string;
  household_id: string;
  name: string;
  income_type: IncomeType;
  amount_minor: number;
  currency_code: string;
  frequency: RecurrenceFrequency;
  start_date: string | null;
  end_date: string | null;
  is_active: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncomeTransactionRecord {
  id: string;
  household_id: string;
  income_source_id: string | null;
  description: string;
  amount_minor: number;
  currency_code: string;
  transaction_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export class IncomeRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  createSource(input: {
    id: string;
    householdId: string;
    name: string;
    incomeType: IncomeType;
    amountMinor: number;
    currencyCode: string;
    frequency: RecurrenceFrequency;
    startDate?: string | null;
    notes?: string | null;
  }): IncomeSourceRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO income_sources
       (id, household_id, name, income_type, amount_minor, currency_code, frequency, start_date, is_active, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.name,
        input.incomeType,
        input.amountMinor,
        input.currencyCode,
        input.frequency,
        input.startDate ?? null,
        input.notes ?? null,
        now,
        now,
      ]
    );
    return this.db.execute<IncomeSourceRecord>('SELECT * FROM income_sources WHERE id = ?', [
      input.id,
    ]).rows[0]!;
  }

  listSources(householdId: string, onlyActive = false): IncomeSourceRecord[] {
    const sql = onlyActive
      ? 'SELECT * FROM income_sources WHERE household_id = ? AND is_active = 1 ORDER BY created_at DESC'
      : 'SELECT * FROM income_sources WHERE household_id = ? ORDER BY created_at DESC';
    return this.db.execute<IncomeSourceRecord>(sql, [householdId]).rows;
  }

  recordTransaction(input: {
    id: string;
    householdId: string;
    incomeSourceId?: string | null;
    description: string;
    amountMinor: number;
    currencyCode: string;
    transactionDate: string;
    notes?: string | null;
  }): IncomeTransactionRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO income_transactions
       (id, household_id, income_source_id, description, amount_minor, currency_code, transaction_date, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.incomeSourceId ?? null,
        input.description,
        input.amountMinor,
        input.currencyCode,
        input.transactionDate,
        input.notes ?? null,
        now,
        now,
      ]
    );
    return this.db.execute<IncomeTransactionRecord>(
      'SELECT * FROM income_transactions WHERE id = ?',
      [input.id]
    ).rows[0]!;
  }

  listTransactions(householdId: string): IncomeTransactionRecord[] {
    return this.db.execute<IncomeTransactionRecord>(
      'SELECT * FROM income_transactions WHERE household_id = ? ORDER BY transaction_date DESC',
      [householdId]
    ).rows;
  }
}
