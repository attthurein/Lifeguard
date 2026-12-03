import type { ExpenseType, RecurrenceFrequency } from '@lifeguard/contracts';
import {
  CurrencyMismatchError,
  divideRoundHalfUp,
  type ExactMoney,
} from '../money';

export interface IncomeSourceInput {
  amountMinor: bigint;
  currencyCode: string;
  frequency: RecurrenceFrequency;
  isActive: boolean;
  /** Required only if frequency === 'irregular' and user provides an estimated monthly average */
  irregularMonthlyEstimateMinor?: bigint;
}

export interface MonthlyExpenseInput {
  amountMinor: bigint;
  currencyCode: string;
  expenseType: ExpenseType;
  frequency?: RecurrenceFrequency;
}

export interface CashflowSummary {
  currencyCode: string;
  monthlyIncomeMinor: bigint;
  monthlyEssentialExpensesMinor: bigint;
  monthlyDiscretionaryExpensesMinor: bigint;
  monthlyTotalExpensesMinor: bigint;
  netCashflowMinor: bigint;
  assumptions: string[];
}

export function normalizeToMonthlyMinor(
  amountMinor: bigint,
  frequency: RecurrenceFrequency,
  irregularMonthlyEstimateMinor?: bigint
): { monthlyMinor: bigint; assumption?: string } {
  switch (frequency) {
    case 'monthly':
      return { monthlyMinor: amountMinor };
    case 'weekly':
      return {
        monthlyMinor: divideRoundHalfUp(amountMinor * 52n, 12n),
        assumption: 'Weekly amounts normalized using 52/12 weeks per month.',
      };
    case 'biweekly':
      return {
        monthlyMinor: divideRoundHalfUp(amountMinor * 26n, 12n),
        assumption: 'Biweekly amounts normalized using 26/12 periods per month.',
      };
    case 'quarterly':
      return {
        monthlyMinor: divideRoundHalfUp(amountMinor, 3n),
        assumption: 'Quarterly amounts divided evenly by 3 months.',
      };
    case 'yearly':
      return {
        monthlyMinor: divideRoundHalfUp(amountMinor, 12n),
        assumption: 'Yearly amounts divided evenly by 12 months.',
      };
    case 'irregular':
      return {
        monthlyMinor: irregularMonthlyEstimateMinor ?? 0n,
        assumption:
          irregularMonthlyEstimateMinor !== undefined
            ? 'Irregular income uses explicit user-provided monthly estimate.'
            : 'Irregular income without a monthly estimate is excluded (counted as 0) to stay conservative.',
      };
  }
}

export function calculateMonthlyIncome(
  sources: readonly IncomeSourceInput[],
  currencyCode: string
): { total: ExactMoney; assumptions: string[] } {
  let totalMinor = 0n;
  const assumptions = new Set<string>();

  for (const src of sources) {
    if (!src.isActive) {
      continue;
    }
    if (src.currencyCode !== currencyCode) {
      throw new CurrencyMismatchError(currencyCode, src.currencyCode);
    }
    const { monthlyMinor, assumption } = normalizeToMonthlyMinor(
      src.amountMinor,
      src.frequency,
      src.irregularMonthlyEstimateMinor
    );
    totalMinor += monthlyMinor;
    if (assumption) {
      assumptions.add(assumption);
    }
  }

  return {
    total: { amountMinor: totalMinor, currencyCode },
    assumptions: [...assumptions],
  };
}

export function calculateMonthlyExpensesByType(
  expenses: readonly MonthlyExpenseInput[],
  currencyCode: string
): {
  essential: ExactMoney;
  discretionary: ExactMoney;
  total: ExactMoney;
  assumptions: string[];
} {
  let essentialMinor = 0n;
  let discretionaryMinor = 0n;
  const assumptions = new Set<string>();

  for (const exp of expenses) {
    if (exp.currencyCode !== currencyCode) {
      throw new CurrencyMismatchError(currencyCode, exp.currencyCode);
    }
    const { monthlyMinor, assumption } = normalizeToMonthlyMinor(
      exp.amountMinor,
      exp.frequency ?? 'monthly'
    );
    if (assumption) {
      assumptions.add(assumption);
    }
    if (exp.expenseType === 'essential') {
      essentialMinor += monthlyMinor;
    } else {
      discretionaryMinor += monthlyMinor;
    }
  }

  return {
    essential: { amountMinor: essentialMinor, currencyCode },
    discretionary: { amountMinor: discretionaryMinor, currencyCode },
    total: { amountMinor: essentialMinor + discretionaryMinor, currencyCode },
    assumptions: [...assumptions],
  };
}

export function calculateNetCashflow(
  sources: readonly IncomeSourceInput[],
  expenses: readonly MonthlyExpenseInput[],
  currencyCode: string
): CashflowSummary {
  const income = calculateMonthlyIncome(sources, currencyCode);
  const exp = calculateMonthlyExpensesByType(expenses, currencyCode);

  return {
    currencyCode,
    monthlyIncomeMinor: income.total.amountMinor,
    monthlyEssentialExpensesMinor: exp.essential.amountMinor,
    monthlyDiscretionaryExpensesMinor: exp.discretionary.amountMinor,
    monthlyTotalExpensesMinor: exp.total.amountMinor,
    netCashflowMinor: income.total.amountMinor - exp.total.amountMinor,
    assumptions: [...new Set([...income.assumptions, ...exp.assumptions])],
  };
}
