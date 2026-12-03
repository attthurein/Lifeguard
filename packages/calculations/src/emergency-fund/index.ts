import {
  CurrencyMismatchError,
  formatExactRatio,
  InvalidMonetaryInputError,
  type ExactMoney,
} from '../money';

export interface EmergencyFundInput {
  monthlyEssentialExpenses: ExactMoney;
  availableEmergencySavings: ExactMoney;
  targetMonths: number;
  manualTarget?: ExactMoney | null;
}

export interface EmergencyFundResult {
  currencyCode: string;
  targetMonths: number;
  targetAmountMinor: bigint;
  availableSavingsMinor: bigint;
  fundingGapMinor: bigint;
  /** Exact decimal string (e.g. "3.0"), or null when monthlyEssentialExpenses === 0 */
  coverageMonths: string | null;
  /** Exact integer percentage capped at 100 for progress bar display, or null if target === 0 */
  progressPct: number | null;
  assumptions: string[];
}

export function calculateEmergencyFund(input: EmergencyFundInput): EmergencyFundResult {
  const { monthlyEssentialExpenses, availableEmergencySavings, targetMonths, manualTarget } = input;
  const currencyCode = monthlyEssentialExpenses.currencyCode;

  if (availableEmergencySavings.currencyCode !== currencyCode) {
    throw new CurrencyMismatchError(currencyCode, availableEmergencySavings.currencyCode);
  }
  if (manualTarget && manualTarget.currencyCode !== currencyCode) {
    throw new CurrencyMismatchError(currencyCode, manualTarget.currencyCode);
  }
  if (!Number.isInteger(targetMonths) || targetMonths <= 0) {
    throw new InvalidMonetaryInputError(`targetMonths must be a positive integer, got ${targetMonths}`);
  }
  if (monthlyEssentialExpenses.amountMinor < 0n || availableEmergencySavings.amountMinor < 0n) {
    throw new InvalidMonetaryInputError('Emergency fund expenses and savings cannot be negative');
  }

  const assumptions: string[] = [
    'Only user-designated liquid emergency savings are counted; illiquid property is excluded.',
  ];

  const targetAmountMinor = manualTarget
    ? manualTarget.amountMinor
    : monthlyEssentialExpenses.amountMinor * BigInt(targetMonths);

  if (manualTarget) {
    assumptions.push('Emergency fund target uses explicit user-defined manual target amount.');
  } else {
    assumptions.push(`Emergency fund target = Monthly Essential Expenses × ${targetMonths} months.`);
  }

  const fundingGapMinor =
    targetAmountMinor > availableEmergencySavings.amountMinor
      ? targetAmountMinor - availableEmergencySavings.amountMinor
      : 0n;

  const coverageMonths =
    monthlyEssentialExpenses.amountMinor > 0n
      ? formatExactRatio(
          availableEmergencySavings.amountMinor,
          monthlyEssentialExpenses.amountMinor,
          1
        )
      : null;

  if (coverageMonths === null) {
    assumptions.push('Coverage months cannot be calculated because monthly essential expenses are 0.');
  }

  let progressPct: number | null = null;
  if (targetAmountMinor > 0n) {
    const rawPct = Number((availableEmergencySavings.amountMinor * 100n) / targetAmountMinor);
    progressPct = Math.min(100, Math.max(0, rawPct));
  }

  return {
    currencyCode,
    targetMonths,
    targetAmountMinor,
    availableSavingsMinor: availableEmergencySavings.amountMinor,
    fundingGapMinor,
    coverageMonths,
    progressPct,
    assumptions,
  };
}
