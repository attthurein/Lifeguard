import type { ExpenseType } from '@lifeguard/contracts';

export type CategoryKind = 'income' | 'expense';

export interface CategoryItem {
  id: string;
  key: string;
  label?: string; // used for user-created custom categories
  kind: CategoryKind;
  defaultExpenseType?: ExpenseType;
  iconName: string;
  tintColor: string;
  tintBg: string;
  isSystem: boolean;
}

export const SYSTEM_INCOME_CATEGORIES: readonly CategoryItem[] = [
  {
    id: 'cat-inc-salary',
    key: 'salary',
    kind: 'income',
    iconName: 'briefcase',
    tintColor: '#38D9A9',
    tintBg: 'rgba(56, 217, 169, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-inc-business',
    key: 'business',
    kind: 'income',
    iconName: 'store',
    tintColor: '#73A9FF',
    tintBg: 'rgba(115, 169, 255, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-inc-freelance',
    key: 'freelance',
    kind: 'income',
    iconName: 'laptop',
    tintColor: '#A78BFA',
    tintBg: 'rgba(167, 139, 250, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-inc-rental',
    key: 'rental',
    kind: 'income',
    iconName: 'building',
    tintColor: '#FFB454',
    tintBg: 'rgba(255, 180, 84, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-inc-passive',
    key: 'passive',
    kind: 'income',
    iconName: 'trending-up',
    tintColor: '#38D9A9',
    tintBg: 'rgba(56, 217, 169, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-inc-pension',
    key: 'pension',
    kind: 'income',
    iconName: 'landmark',
    tintColor: '#73A9FF',
    tintBg: 'rgba(115, 169, 255, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-inc-other',
    key: 'other',
    kind: 'income',
    iconName: 'tag',
    tintColor: '#A9BDD9',
    tintBg: 'rgba(169, 189, 217, 0.16)',
    isSystem: true,
  },
] as const;

export const SYSTEM_EXPENSE_CATEGORIES: readonly CategoryItem[] = [
  {
    id: 'cat-exp-housing',
    key: 'housing',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'home',
    tintColor: '#73A9FF',
    tintBg: 'rgba(115, 169, 255, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-food',
    key: 'food',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'utensils',
    tintColor: '#FFB454',
    tintBg: 'rgba(255, 180, 84, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-transportation',
    key: 'transportation',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'car',
    tintColor: '#60A5FA',
    tintBg: 'rgba(96, 165, 250, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-utilities',
    key: 'utilities',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'zap',
    tintColor: '#FACC15',
    tintBg: 'rgba(250, 204, 21, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-healthcare',
    key: 'healthcare',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'heart-pulse',
    tintColor: '#FF647C',
    tintBg: 'rgba(255, 100, 124, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-education',
    key: 'education',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'graduation-cap',
    tintColor: '#A78BFA',
    tintBg: 'rgba(167, 139, 250, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-debt_payment',
    key: 'debt_payment',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'credit-card',
    tintColor: '#FB923C',
    tintBg: 'rgba(251, 146, 60, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-insurance',
    key: 'insurance',
    kind: 'expense',
    defaultExpenseType: 'essential',
    iconName: 'shield',
    tintColor: '#38D9A9',
    tintBg: 'rgba(56, 217, 169, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-entertainment',
    key: 'entertainment',
    kind: 'expense',
    defaultExpenseType: 'discretionary',
    iconName: 'film',
    tintColor: '#F472B6',
    tintBg: 'rgba(244, 114, 182, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-shopping',
    key: 'shopping',
    kind: 'expense',
    defaultExpenseType: 'discretionary',
    iconName: 'shopping-bag',
    tintColor: '#C084FC',
    tintBg: 'rgba(192, 132, 252, 0.16)',
    isSystem: true,
  },
  {
    id: 'cat-exp-other',
    key: 'other',
    kind: 'expense',
    defaultExpenseType: 'discretionary',
    iconName: 'tag',
    tintColor: '#A9BDD9',
    tintBg: 'rgba(169, 189, 217, 0.16)',
    isSystem: true,
  },
] as const;

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  ...SYSTEM_INCOME_CATEGORIES,
  ...SYSTEM_EXPENSE_CATEGORIES,
];
