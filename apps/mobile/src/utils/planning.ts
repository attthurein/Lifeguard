import type { SupportedCurrencyCode } from '@lifeguard/contracts';

export type DebtPayoffStrategy = 'avalanche' | 'snowball';

export interface DebtInputItem {
  id: string;
  name: string;
  outstandingMinor: bigint;
  monthlyPaymentMinor: bigint;
  interestRateDecimal?: string;
  currencyCode: SupportedCurrencyCode;
}

export interface DebtPayoffStep {
  id: string;
  name: string;
  interestRatePct: number;
  payoffMonth: number;
  interestPaidMinor: bigint;
}

export interface DebtPayoffPlanResult {
  strategy: DebtPayoffStrategy;
  monthsToDebtFree: number;
  totalInterestPaidMinor: bigint;
  totalPaidMinor: bigint;
  capped: boolean;
  payoffOrder: DebtPayoffStep[];
}

export type SavingsGoalCategory = 'house' | 'car' | 'education' | 'travel' | 'business' | 'other';

export interface SavingsGoalItem {
  id: string;
  name: string;
  category: SavingsGoalCategory;
  targetAmountMinor: bigint;
  savedAmountMinor: bigint;
  currencyCode: SupportedCurrencyCode;
  targetDate?: string; // YYYY-MM-DD
}

export interface SavingsGoalProgress {
  progressPct: number;
  remainingMinor: bigint;
  isCompleted: boolean;
  monthsRemaining: number | null;
  requiredMonthlyMinor: bigint | null;
}

/**
 * Parses an annual interest rate string like "12.5" into basis points (1250n = 12.50%).
 */
export function parseAnnualRateToBps(rateDecimal?: string): bigint {
  if (!rateDecimal) return 0n;
  const parsed = Number.parseFloat(rateDecimal.replace(/[^0-9.]/g, ''));
  if (Number.isNaN(parsed) || parsed <= 0) return 0n;
  return BigInt(Math.round(Math.min(100, parsed) * 100));
}

/**
 * Deterministic BigInt debt payoff simulator supporting Avalanche (highest interest rate first)
 * and Snowball (smallest outstanding balance first).
 */
export function simulateDebtPayoff(params: {
  liabilities: readonly DebtInputItem[];
  currencyCode: SupportedCurrencyCode;
  strategy: DebtPayoffStrategy;
  extraMonthlyMinor?: bigint;
  maxMonths?: number;
}): DebtPayoffPlanResult {
  const maxMonths = params.maxMonths ?? 360;
  const extraMonthlyMinor =
    params.extraMonthlyMinor && params.extraMonthlyMinor > 0n ? params.extraMonthlyMinor : 0n;

  const activeDebts = params.liabilities
    .filter((d) => d.currencyCode === params.currencyCode && d.outstandingMinor > 0n)
    .map((d) => ({
      id: d.id,
      name: d.name,
      balance: d.outstandingMinor,
      minPayment: d.monthlyPaymentMinor > 0n ? d.monthlyPaymentMinor : 0n,
      rateBps: parseAnnualRateToBps(d.interestRateDecimal),
      ratePct: Number(parseAnnualRateToBps(d.interestRateDecimal)) / 100,
      interestPaid: 0n,
      payoffMonth: 0,
    }));

  if (activeDebts.length === 0) {
    return {
      strategy: params.strategy,
      monthsToDebtFree: 0,
      totalInterestPaidMinor: 0n,
      totalPaidMinor: 0n,
      capped: false,
      payoffOrder: [],
    };
  }

  // Sort according to strategy
  activeDebts.sort((a, b) => {
    if (params.strategy === 'avalanche') {
      if (b.rateBps !== a.rateBps) return b.rateBps > a.rateBps ? 1 : -1;
      return a.balance < b.balance ? -1 : a.balance > b.balance ? 1 : 0;
    }
    // Snowball: smallest balance first, tie-break by highest interest rate
    if (a.balance !== b.balance) return a.balance < b.balance ? -1 : 1;
    return b.rateBps > a.rateBps ? 1 : b.rateBps < a.rateBps ? -1 : 0;
  });

  const totalBaseBudget =
    activeDebts.reduce((sum, d) => sum + d.minPayment, 0n) + extraMonthlyMinor;

  if (totalBaseBudget <= 0n) {
    return {
      strategy: params.strategy,
      monthsToDebtFree: maxMonths,
      totalInterestPaidMinor: 0n,
      totalPaidMinor: 0n,
      capped: true,
      payoffOrder: activeDebts.map((d) => ({
        id: d.id,
        name: d.name,
        interestRatePct: d.ratePct,
        payoffMonth: maxMonths,
        interestPaidMinor: 0n,
      })),
    };
  }

  let month = 0;
  let totalInterestPaidMinor = 0n;
  let totalPaidMinor = 0n;
  const payoffOrder: DebtPayoffStep[] = [];

  while (month < maxMonths && activeDebts.some((d) => d.balance > 0n)) {
    month += 1;

    // 1. Accrue monthly interest (balance * annualBps / 120000)
    for (const debt of activeDebts) {
      if (debt.balance <= 0n) continue;
      const monthlyInterest = (debt.balance * debt.rateBps + 60000n) / 120000n;
      debt.balance += monthlyInterest;
      debt.interestPaid += monthlyInterest;
      totalInterestPaidMinor += monthlyInterest;
    }

    // 2. Pay minimum payments on all active debts first
    let remainingBudget = totalBaseBudget;
    for (const debt of activeDebts) {
      if (debt.balance <= 0n || remainingBudget <= 0n) continue;
      const desired = debt.minPayment > 0n ? debt.minPayment : 0n;
      const payment =
        desired <= debt.balance
          ? desired <= remainingBudget
            ? desired
            : remainingBudget
          : debt.balance <= remainingBudget
            ? debt.balance
            : remainingBudget;
      debt.balance -= payment;
      remainingBudget -= payment;
      totalPaidMinor += payment;
      if (debt.balance === 0n && debt.payoffMonth === 0) {
        debt.payoffMonth = month;
        payoffOrder.push({
          id: debt.id,
          name: debt.name,
          interestRatePct: debt.ratePct,
          payoffMonth: month,
          interestPaidMinor: debt.interestPaid,
        });
      }
    }

    // 3. Roll all remaining budget (extra + freed minimums) into priority debts in order
    for (const debt of activeDebts) {
      if (debt.balance <= 0n || remainingBudget <= 0n) continue;
      const extraPay = remainingBudget <= debt.balance ? remainingBudget : debt.balance;
      debt.balance -= extraPay;
      remainingBudget -= extraPay;
      totalPaidMinor += extraPay;
      if (debt.balance === 0n && debt.payoffMonth === 0) {
        debt.payoffMonth = month;
        payoffOrder.push({
          id: debt.id,
          name: debt.name,
          interestRatePct: debt.ratePct,
          payoffMonth: month,
          interestPaidMinor: debt.interestPaid,
        });
      }
    }
  }

  const capped = activeDebts.some((d) => d.balance > 0n);
  if (capped) {
    for (const debt of activeDebts) {
      if (debt.payoffMonth === 0) {
        payoffOrder.push({
          id: debt.id,
          name: debt.name,
          interestRatePct: debt.ratePct,
          payoffMonth: maxMonths,
          interestPaidMinor: debt.interestPaid,
        });
      }
    }
  }

  return {
    strategy: params.strategy,
    monthsToDebtFree: month,
    totalInterestPaidMinor,
    totalPaidMinor,
    capped,
    payoffOrder,
  };
}

export function computeSavingsGoalProgress(
  goal: SavingsGoalItem,
  todayIso = new Date().toISOString().slice(0, 10)
): SavingsGoalProgress {
  const remainingMinor =
    goal.targetAmountMinor > goal.savedAmountMinor
      ? goal.targetAmountMinor - goal.savedAmountMinor
      : 0n;
  const isCompleted = remainingMinor === 0n && goal.targetAmountMinor > 0n;
  const progressPct =
    goal.targetAmountMinor > 0n
      ? Math.min(100, Math.round(Number((goal.savedAmountMinor * 100n) / goal.targetAmountMinor)))
      : 0;

  let monthsRemaining: number | null = null;
  let requiredMonthlyMinor: bigint | null = null;

  if (goal.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(goal.targetDate)) {
    const start = new Date(`${todayIso}T00:00:00Z`);
    const end = new Date(`${goal.targetDate}T00:00:00Z`);
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 0) {
      monthsRemaining = Math.max(1, Math.ceil(diffDays / 30));
      requiredMonthlyMinor =
        remainingMinor > 0n
          ? (remainingMinor + BigInt(monthsRemaining) - 1n) / BigInt(monthsRemaining)
          : 0n;
    } else {
      monthsRemaining = 0;
      requiredMonthlyMinor = remainingMinor;
    }
  }

  return {
    progressPct,
    remainingMinor,
    isCompleted,
    monthsRemaining,
    requiredMonthlyMinor,
  };
}
