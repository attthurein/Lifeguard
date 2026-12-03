import type { DatabaseAdapter } from '../connection/types';
import type { ExpenseType } from '@lifeguard/contracts';

export interface SeedExpenseCategory {
  id: string;
  name: string;
  icon: string;
  categoryType: ExpenseType;
}

export const DEFAULT_EXPENSE_CATEGORIES: readonly SeedExpenseCategory[] = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'housing', icon: 'home', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'food', icon: 'utensils', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'transportation', icon: 'car', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000004', name: 'utilities', icon: 'zap', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000005', name: 'healthcare', icon: 'heart-pulse', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000006', name: 'education', icon: 'graduation-cap', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000007', name: 'debt_payment', icon: 'credit-card', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000008', name: 'insurance', icon: 'shield', categoryType: 'essential' },
  { id: '00000000-0000-4000-8000-000000000009', name: 'entertainment', icon: 'film', categoryType: 'discretionary' },
  { id: '00000000-0000-4000-8000-000000000010', name: 'shopping', icon: 'shopping-bag', categoryType: 'discretionary' },
  { id: '00000000-0000-4000-8000-000000000011', name: 'other', icon: 'circle-ellipsis', categoryType: 'discretionary' },
] as const;

export function seedExpenseCategories(db: DatabaseAdapter): void {
  const now = new Date().toISOString();
  db.transaction(() => {
    for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
      db.execute(
        `INSERT OR IGNORE INTO expense_categories
         (id, household_id, name, icon, category_type, is_system, is_active, created_at, updated_at)
         VALUES (?, NULL, ?, ?, ?, 1, 1, ?, ?)`,
        [cat.id, cat.name, cat.icon, cat.categoryType, now, now]
      );
    }
  });
}
