import type { ExpenseType } from '@lifeguard/contracts';
import type { DatabaseAdapter } from '../connection/types';

export interface ExpenseCategoryRecord {
  id: string;
  household_id: string | null;
  name: string;
  icon: string | null;
  category_type: ExpenseType;
  is_system: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface ExpenseRecord {
  id: string;
  household_id: string;
  category_id: string | null;
  description: string;
  amount_minor: number;
  currency_code: string;
  expense_date: string;
  expense_type: ExpenseType;
  recurring_rule_id: string | null;
  occurrence_key: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export class ExpenseRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  listCategories(householdId?: string): ExpenseCategoryRecord[] {
    if (householdId) {
      return this.db.execute<ExpenseCategoryRecord>(
        `SELECT * FROM expense_categories
         WHERE (household_id IS NULL OR household_id = ?) AND is_active = 1
         ORDER BY is_system DESC, name ASC`,
        [householdId]
      ).rows;
    }
    return this.db.execute<ExpenseCategoryRecord>(
      'SELECT * FROM expense_categories WHERE is_active = 1 ORDER BY is_system DESC, name ASC'
    ).rows;
  }

  deleteCategory(categoryId: string): void {
    // ON DELETE SET NULL preserves historical expense transactions.
    this.db.execute('DELETE FROM expense_categories WHERE id = ?', [categoryId]);
  }

  createExpense(input: {
    id: string;
    householdId: string;
    categoryId?: string | null;
    description: string;
    amountMinor: number;
    currencyCode: string;
    expenseDate: string;
    expenseType: ExpenseType;
    recurringRuleId?: string | null;
    occurrenceKey?: string | null;
    notes?: string | null;
  }): ExpenseRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO expenses
       (id, household_id, category_id, description, amount_minor, currency_code, expense_date, expense_type, recurring_rule_id, occurrence_key, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.categoryId ?? null,
        input.description,
        input.amountMinor,
        input.currencyCode,
        input.expenseDate,
        input.expenseType,
        input.recurringRuleId ?? null,
        input.occurrenceKey ?? null,
        input.notes ?? null,
        now,
        now,
      ]
    );
    return this.db.execute<ExpenseRecord>('SELECT * FROM expenses WHERE id = ?', [input.id])
      .rows[0]!;
  }

  listExpenses(householdId: string): ExpenseRecord[] {
    return this.db.execute<ExpenseRecord>(
      'SELECT * FROM expenses WHERE household_id = ? ORDER BY expense_date DESC',
      [householdId]
    ).rows;
  }
}
