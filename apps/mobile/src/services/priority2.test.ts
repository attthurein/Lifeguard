import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFinancialStore } from '../store/useFinancialStore';
import {
  advanceRecurringDate,
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeCategoryBreakdownByRange,
  computeMonthlyTrend,
  computePeriodTotalsByRange,
  getDueRecurringRules,
  shiftMonthKey,
} from '../utils/analytics';
import {
  buildReminderDescriptors,
  syncLocalReminders,
  type LocalNotificationsAdapter,
} from './localNotifications';

describe('Priority 2: Analytics, Budgets, Recurring Rules & Offline Reminders', () => {
  afterEach(() => {
    useFinancialStore.getState().clearAllFinancialData();
  });

  it('computes 6-month trend and category breakdown accurately using BigInt', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');

    const incomes = [
      { amountMinor: 100000000n, currencyCode: 'MMK' as const, date: '2026-11-01' },
      { amountMinor: 120000000n, currencyCode: 'MMK' as const, date: '2026-12-01' },
    ];
    const expenses = [
      { category: 'housing', amountMinor: 30000000n, currencyCode: 'MMK' as const, date: '2026-12-02' },
      { category: 'food', amountMinor: 10000000n, currencyCode: 'MMK' as const, date: '2026-12-05' },
      { category: 'food', amountMinor: 5000000n, currencyCode: 'MMK' as const, date: '2026-11-10' },
    ];

    const trend = computeMonthlyTrend(incomes, expenses, 'MMK', '2026-12', 6);
    expect(trend).toHaveLength(6);
    expect(trend[4]?.monthKey).toBe('2026-11');
    expect(trend[4]?.netMinor).toBe(95000000n);
    expect(trend[5]?.monthKey).toBe('2026-12');
    expect(trend[5]?.incomeMinor).toBe(120000000n);
    expect(trend[5]?.expenseMinor).toBe(40000000n);

    const decBreakdown = computeCategoryBreakdown(expenses, 'MMK', '2026-12');
    expect(decBreakdown).toHaveLength(2);
    expect(decBreakdown[0]?.categoryKey).toBe('housing');
    expect(decBreakdown[0]?.sharePct).toBe(75);
    expect(decBreakdown[1]?.categoryKey).toBe('food');
    expect(decBreakdown[1]?.sharePct).toBe(25);

    // Custom date range filtering (Nov 5 -> Dec 3 includes Nov 10 food + Dec 1 salary + Dec 2 housing)
    const rangeTotals = computePeriodTotalsByRange(incomes, expenses, 'MMK', '2026-11-05', '2026-12-03');
    expect(rangeTotals.incomeMinor).toBe(120000000n);
    expect(rangeTotals.expenseMinor).toBe(35000000n);
    expect(rangeTotals.netMinor).toBe(85000000n);

    const rangeBreakdown = computeCategoryBreakdownByRange(expenses, 'MMK', '2026-11-05', '2026-12-03');
    expect(rangeBreakdown).toHaveLength(2);
    expect(rangeBreakdown[0]?.categoryKey).toBe('housing');
  });

  it('evaluates monthly budget limits with safe, warning (>=80%), and exceeded (>=100%) alerts', () => {
    const budgets = [
      { id: 'b1', categoryKey: 'food', limitMinor: 10000000n, currencyCode: 'MMK' as const },
      { id: 'b2', categoryKey: 'shopping', limitMinor: 10000000n, currencyCode: 'MMK' as const },
      { id: 'b3', categoryKey: 'utilities', limitMinor: 10000000n, currencyCode: 'MMK' as const },
    ];
    const expenses = [
      { category: 'food', amountMinor: 5000000n, currencyCode: 'MMK' as const, date: '2026-12-03' },
      { category: 'shopping', amountMinor: 8500000n, currencyCode: 'MMK' as const, date: '2026-12-03' },
      { category: 'utilities', amountMinor: 12000000n, currencyCode: 'MMK' as const, date: '2026-12-03' },
    ];

    const statuses = computeBudgetStatuses(budgets, expenses, 'MMK', '2026-12');
    const byCat = Object.fromEntries(statuses.map((s) => [s.budget.categoryKey, s]));

    expect(byCat.food?.status).toBe('safe');
    expect(byCat.food?.usagePct).toBe(50);

    expect(byCat.shopping?.status).toBe('warning');
    expect(byCat.shopping?.usagePct).toBe(85);

    expect(byCat.utilities?.status).toBe('exceeded');
    expect(byCat.utilities?.usagePct).toBe(120);
    expect(byCat.utilities?.remainingMinor).toBe(-2000000n);
  });

  it('advances recurring dates safely and posts due rules into transactions', () => {
    expect(advanceRecurringDate('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(advanceRecurringDate('2026-12-01', 'weekly')).toBe('2026-12-08');

    const store = useFinancialStore.getState();
    store.addRecurringRule({
      id: 'rec-rent',
      kind: 'expense',
      title: 'Apartment Rent',
      categoryKey: 'housing',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 35000000n,
      currencyCode: 'MMK',
      frequency: 'monthly',
      nextDueDate: '2026-12-01',
      isActive: true,
    });

    const due = getDueRecurringRules(useFinancialStore.getState().recurringRules, '2026-12-03');
    expect(due).toHaveLength(1);

    const posted = useFinancialStore.getState().postRecurringRule('rec-rent', '2026-12-03');
    expect(posted).toBe(true);

    const after = useFinancialStore.getState();
    expect(after.expenses).toHaveLength(1);
    expect(after.expenses[0]?.description).toBe('Apartment Rent');
    expect(after.expenses[0]?.amountMinor).toBe(35000000n);
    expect(after.recurringRules[0]?.nextDueDate).toBe('2027-01-01');

    // Snapshot round-trip preserves budgets & recurring rules
    after.upsertBudget({
      id: 'bud-food-MMK',
      categoryKey: 'food',
      limitMinor: 20000000n,
      currencyCode: 'MMK',
    });
    const json = useFinancialStore.getState().exportSnapshotJson();
    useFinancialStore.getState().clearAllFinancialData();
    useFinancialStore.getState().importSnapshotJson(json);

    expect(useFinancialStore.getState().budgets[0]?.limitMinor).toBe(20000000n);
    expect(useFinancialStore.getState().recurringRules[0]?.amountMinor).toBe(35000000n);
  });

  it('schedules privacy-safe offline reminders without leaking monetary amounts', async () => {
    const now = new Date('2026-12-03T10:00:00Z');
    const policies = [
      {
        id: 'pol-1',
        providerName: 'AIA Myanmar',
        policyName: 'Family Health',
        coverageType: 'health' as const,
        coverageAmountMinor: 5000000000n,
        premiumMinor: 120000000n,
        currencyCode: 'MMK' as const,
        expiryDate: '2026-12-30',
      },
    ];
    const recurringRules = [
      {
        id: 'rec-1',
        kind: 'expense' as const,
        title: 'Internet Bill',
        categoryKey: 'utilities',
        accountId: 'kpay',
        expenseType: 'essential' as const,
        amountMinor: 4500000n,
        currencyCode: 'MMK' as const,
        frequency: 'monthly' as const,
        nextDueDate: '2026-12-10',
        isActive: true,
      },
    ];

    const descriptors = buildReminderDescriptors({
      dailyReminderEnabled: true,
      policyExpiryReminderEnabled: true,
      recurringReminderEnabled: true,
      reminderHour: 21,
      reminderMinute: 30,
      policyLeadDays: 7,
      recurringLeadDays: 2,
      alertHour: 8,
      alertMinute: 15,
      policies,
      recurringRules,
      now,
    });

    expect(descriptors).toHaveLength(3);
    expect(descriptors[0]?.dailyHour).toBe(21);
    expect(descriptors[0]?.dailyMinute).toBe(30);
    // Policy expires 2026-12-30, 7 days before = 2026-12-23 at 08:15Z
    expect(descriptors[1]?.triggerDate?.toISOString()).toBe('2026-12-23T08:15:00.000Z');
    // Recurring due 2026-12-10, 2 days before = 2026-12-08 at 08:15Z
    expect(descriptors[2]?.triggerDate?.toISOString()).toBe('2026-12-08T08:15:00.000Z');
    // Privacy check: no monetary amounts leaked into notification bodies
    for (const d of descriptors) {
      expect(d.body).not.toContain('5000000000');
      expect(d.body).not.toContain('4500000');
    }

    const cancelSpy = vi.fn(async () => undefined);
    const scheduleSpy = vi.fn(async () => 'notif-id');
    const adapter: LocalNotificationsAdapter = {
      requestPermissionsAsync: async () => true,
      cancelAllScheduledAsync: cancelSpy,
      scheduleReminderAsync: scheduleSpy,
    };

    const res = await syncLocalReminders({
      dailyReminderEnabled: true,
      policyExpiryReminderEnabled: true,
      recurringReminderEnabled: true,
      reminderHour: 20,
      policies,
      recurringRules,
      now,
      adapter,
    });

    expect(res).toEqual({ supported: true, permissionGranted: true, scheduledCount: 3 });
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(scheduleSpy).toHaveBeenCalledTimes(3);
  });
});
