import type { ExpenseType, SupportedCurrencyCode } from '@lifeguard/contracts';

export interface MonthlyBudgetItem {
  id: string;
  categoryKey: string;
  limitMinor: bigint;
  currencyCode: SupportedCurrencyCode;
}

export type RecurringRuleFrequency = 'monthly' | 'weekly';

export interface RecurringRuleItem {
  id: string;
  kind: 'income' | 'expense';
  title: string;
  categoryKey: string;
  accountId: string;
  expenseType?: ExpenseType;
  amountMinor: bigint;
  currencyCode: SupportedCurrencyCode;
  frequency: RecurringRuleFrequency;
  nextDueDate: string; // YYYY-MM-DD
  isActive: boolean;
}

export interface CategoryBreakdownEntry {
  categoryKey: string;
  amountMinor: bigint;
  sharePct: number;
}

export interface MonthlyTrendEntry {
  monthKey: string; // YYYY-MM
  shortLabel: string; // e.g. 'Dec'
  incomeMinor: bigint;
  expenseMinor: bigint;
  netMinor: bigint;
}

export type BudgetAlertStatus = 'safe' | 'warning' | 'exceeded';

export interface BudgetStatusEntry {
  budget: MonthlyBudgetItem;
  spentMinor: bigint;
  remainingMinor: bigint;
  usagePct: number;
  status: BudgetAlertStatus;
}

const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function isDateInRange(
  isoDate: string,
  startDate?: string | null,
  endDate?: string | null
): boolean {
  if (startDate && isoDate < startDate) return false;
  if (endDate && isoDate > endDate) return false;
  return true;
}

export function getMonthDateBounds(monthKey: string): { startDate: string; endDate: string } {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number.parseInt(yStr ?? '', 10);
  const monthIdx = Number.parseInt(mStr ?? '', 10) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIdx)) {
    const today = new Date().toISOString().slice(0, 10);
    return { startDate: `${today.slice(0, 7)}-01`, endDate: today };
  }
  const lastDay = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const mm = String(monthIdx + 1).padStart(2, '0');
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function computeCategoryBreakdownByRange(
  expenses: readonly {
    category: string;
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
    date: string;
  }[],
  currencyCode: SupportedCurrencyCode,
  startDate?: string | null,
  endDate?: string | null
): CategoryBreakdownEntry[] {
  const totals = new Map<string, bigint>();
  let grandTotal = 0n;

  for (const exp of expenses) {
    if (exp.currencyCode !== currencyCode) continue;
    if (!isDateInRange(exp.date, startDate, endDate)) continue;
    if (exp.amountMinor <= 0n) continue;
    totals.set(exp.category, (totals.get(exp.category) ?? 0n) + exp.amountMinor);
    grandTotal += exp.amountMinor;
  }

  if (grandTotal <= 0n) return [];

  return Array.from(totals.entries())
    .map(([categoryKey, amountMinor]) => ({
      categoryKey,
      amountMinor,
      sharePct: Math.round(Number((amountMinor * 1000n) / grandTotal)) / 10,
    }))
    .sort((a, b) => (b.amountMinor > a.amountMinor ? 1 : b.amountMinor < a.amountMinor ? -1 : 0));
}

export function computePeriodTotalsByRange(
  incomes: readonly {
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
    date: string;
  }[],
  expenses: readonly {
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
    date: string;
  }[],
  currencyCode: SupportedCurrencyCode,
  startDate?: string | null,
  endDate?: string | null
): { incomeMinor: bigint; expenseMinor: bigint; netMinor: bigint } {
  let incomeMinor = 0n;
  let expenseMinor = 0n;

  for (const inc of incomes) {
    if (inc.currencyCode !== currencyCode) continue;
    if (!isDateInRange(inc.date, startDate, endDate)) continue;
    incomeMinor += inc.amountMinor;
  }

  for (const exp of expenses) {
    if (exp.currencyCode !== currencyCode) continue;
    if (!isDateInRange(exp.date, startDate, endDate)) continue;
    expenseMinor += exp.amountMinor;
  }

  return {
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
  };
}

export function getCurrentMonthKey(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

export function formatMonthKeyLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number.parseInt(yStr ?? '', 10);
  const m = Number.parseInt(mStr ?? '', 10);
  if (Number.isNaN(y) || Number.isNaN(m) || m < 1 || m > 12) return monthKey;
  return `${MONTH_SHORT_NAMES[m - 1]} ${y}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number.parseInt(yStr ?? '', 10);
  const monthIdx = Number.parseInt(mStr ?? '', 10) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIdx)) {
    return getCurrentMonthKey();
  }
  const d = new Date(Date.UTC(year, monthIdx + deltaMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getRecentMonthKeys(anchorMonthKey: string, count = 6): string[] {
  const safeCount = Math.max(1, Math.trunc(count));
  const keys: string[] = [];
  for (let i = safeCount - 1; i >= 0; i--) {
    keys.push(shiftMonthKey(anchorMonthKey, -i));
  }
  return keys;
}

export function computeCategoryBreakdown(
  expenses: readonly {
    category: string;
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
    date: string;
  }[],
  currencyCode: SupportedCurrencyCode,
  monthKey?: string | null
): CategoryBreakdownEntry[] {
  const totals = new Map<string, bigint>();
  let grandTotal = 0n;

  for (const exp of expenses) {
    if (exp.currencyCode !== currencyCode) continue;
    if (monthKey && getMonthKey(exp.date) !== monthKey) continue;
    if (exp.amountMinor <= 0n) continue;
    totals.set(exp.category, (totals.get(exp.category) ?? 0n) + exp.amountMinor);
    grandTotal += exp.amountMinor;
  }

  if (grandTotal <= 0n) return [];

  return Array.from(totals.entries())
    .map(([categoryKey, amountMinor]) => ({
      categoryKey,
      amountMinor,
      sharePct: Math.round(Number((amountMinor * 1000n) / grandTotal)) / 10,
    }))
    .sort((a, b) => (b.amountMinor > a.amountMinor ? 1 : b.amountMinor < a.amountMinor ? -1 : 0));
}

export function computeMonthlyTrend(
  incomes: readonly {
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
    date: string;
  }[],
  expenses: readonly {
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
    date: string;
  }[],
  currencyCode: SupportedCurrencyCode,
  anchorMonthKey: string,
  monthsCount = 6
): MonthlyTrendEntry[] {
  const keys = getRecentMonthKeys(anchorMonthKey, monthsCount);
  const incMap = new Map<string, bigint>();
  const expMap = new Map<string, bigint>();

  for (const inc of incomes) {
    if (inc.currencyCode !== currencyCode) continue;
    const mk = getMonthKey(inc.date);
    incMap.set(mk, (incMap.get(mk) ?? 0n) + inc.amountMinor);
  }

  for (const exp of expenses) {
    if (exp.currencyCode !== currencyCode) continue;
    const mk = getMonthKey(exp.date);
    expMap.set(mk, (expMap.get(mk) ?? 0n) + exp.amountMinor);
  }

  return keys.map((mk) => {
    const mIdx = Number.parseInt(mk.slice(5, 7), 10) - 1;
    const incomeMinor = incMap.get(mk) ?? 0n;
    const expenseMinor = expMap.get(mk) ?? 0n;
    return {
      monthKey: mk,
      shortLabel: MONTH_SHORT_NAMES[mIdx] ?? mk.slice(5, 7),
      incomeMinor,
      expenseMinor,
      netMinor: incomeMinor - expenseMinor,
    };
  });
}

export function computeBudgetStatuses(
  budgets: readonly MonthlyBudgetItem[],
  expenses: readonly {
    category: string;
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
    date: string;
  }[],
  currencyCode: SupportedCurrencyCode,
  monthKey: string
): BudgetStatusEntry[] {
  const spentByCategory = new Map<string, bigint>();
  for (const exp of expenses) {
    if (exp.currencyCode !== currencyCode) continue;
    if (getMonthKey(exp.date) !== monthKey) continue;
    spentByCategory.set(exp.category, (spentByCategory.get(exp.category) ?? 0n) + exp.amountMinor);
  }

  return budgets
    .filter((b) => b.currencyCode === currencyCode && b.limitMinor > 0n)
    .map((budget) => {
      const spentMinor = spentByCategory.get(budget.categoryKey) ?? 0n;
      const remainingMinor = budget.limitMinor - spentMinor;
      const usagePct = Math.round(Number((spentMinor * 100n) / budget.limitMinor));
      const status: BudgetAlertStatus =
        usagePct >= 100 ? 'exceeded' : usagePct >= 80 ? 'warning' : 'safe';
      return {
        budget,
        spentMinor,
        remainingMinor,
        usagePct,
        status,
      };
    })
    .sort((a, b) => b.usagePct - a.usagePct);
}

/**
 * Advances a YYYY-MM-DD date by 1 month or 7 days cleanly in UTC without timezone drift.
 */
export function advanceRecurringDate(
  isoDate: string,
  frequency: RecurringRuleFrequency
): string {
  const parts = isoDate.split('-').map((n) => Number.parseInt(n, 10));
  const year = parts[0] ?? 2026;
  const monthIdx = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;

  if (frequency === 'weekly') {
    const next = new Date(Date.UTC(year, monthIdx, day + 7));
    return next.toISOString().slice(0, 10);
  }

  // Monthly: clamp day to last day of target month (e.g. Jan 31 -> Feb 28/29)
  const targetMonthStart = new Date(Date.UTC(year, monthIdx + 1, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetMonthStart.getUTCFullYear(), targetMonthStart.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);
  const next = new Date(
    Date.UTC(targetMonthStart.getUTCFullYear(), targetMonthStart.getUTCMonth(), clampedDay)
  );
  return next.toISOString().slice(0, 10);
}

export function getDueRecurringRules(
  rules: readonly RecurringRuleItem[],
  todayIso: string
): RecurringRuleItem[] {
  return rules.filter((r) => r.isActive && r.nextDueDate <= todayIso);
}
