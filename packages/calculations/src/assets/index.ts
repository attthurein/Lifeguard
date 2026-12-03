import type { LiquidityType } from '@lifeguard/contracts';
import {
  CurrencyMismatchError,
  formatExactRatio,
  type ExactMoney,
} from '../money';

export interface AssetPositionInput {
  estimatedValueMinor: bigint;
  estimatedSaleMinor?: bigint | null;
  currencyCode: string;
  liquidityType: LiquidityType;
}

export interface LiabilityPositionInput {
  outstandingMinor: bigint;
  monthlyPaymentMinor: bigint;
  currencyCode: string;
}

export interface AssetBreakdownResult {
  currencyCode: string;
  liquidMinor: bigint;
  semiLiquidMinor: bigint;
  illiquidMinor: bigint;
  totalAssetsMinor: bigint;
  /** Conservative liquidation proceeds using estimatedSaleMinor when provided */
  estimatedLiquidationTotalMinor: bigint;
  assumptions: string[];
}

export interface NetWorthResult {
  currencyCode: string;
  totalAssetsMinor: bigint;
  totalLiabilitiesMinor: bigint;
  netWorthMinor: bigint;
  liquidAssetsMinor: bigint;
  assumptions: string[];
}

export interface DebtBurdenResult {
  currencyCode: string;
  totalOutstandingMinor: bigint;
  totalMonthlyPaymentsMinor: bigint;
  /** Exact percentage string (e.g. "25.0"), or null if monthlyIncome === 0 */
  debtToIncomePct: string | null;
  assumptions: string[];
}

export function calculateAssetBreakdown(
  assets: readonly AssetPositionInput[],
  currencyCode: string
): AssetBreakdownResult {
  let liquidMinor = 0n;
  let semiLiquidMinor = 0n;
  let illiquidMinor = 0n;
  let estimatedLiquidationTotalMinor = 0n;

  for (const a of assets) {
    if (a.currencyCode !== currencyCode) {
      throw new CurrencyMismatchError(currencyCode, a.currencyCode);
    }
    if (a.liquidityType === 'liquid') {
      liquidMinor += a.estimatedValueMinor;
    } else if (a.liquidityType === 'semi_liquid') {
      semiLiquidMinor += a.estimatedValueMinor;
    } else {
      illiquidMinor += a.estimatedValueMinor;
    }
    estimatedLiquidationTotalMinor += a.estimatedSaleMinor ?? a.estimatedValueMinor;
  }

  return {
    currencyCode,
    liquidMinor,
    semiLiquidMinor,
    illiquidMinor,
    totalAssetsMinor: liquidMinor + semiLiquidMinor + illiquidMinor,
    estimatedLiquidationTotalMinor,
    assumptions: [
      'Only assets marked as liquid are treated as immediately available emergency funds.',
      'Illiquid and semi-liquid assets are reported separately from emergency cash.',
    ],
  };
}

export function calculateNetWorth(
  assets: readonly AssetPositionInput[],
  liabilities: readonly LiabilityPositionInput[],
  currencyCode: string
): NetWorthResult {
  const breakdown = calculateAssetBreakdown(assets, currencyCode);
  let totalLiabilitiesMinor = 0n;

  for (const l of liabilities) {
    if (l.currencyCode !== currencyCode) {
      throw new CurrencyMismatchError(currencyCode, l.currencyCode);
    }
    totalLiabilitiesMinor += l.outstandingMinor;
  }

  return {
    currencyCode,
    totalAssetsMinor: breakdown.totalAssetsMinor,
    totalLiabilitiesMinor,
    netWorthMinor: breakdown.totalAssetsMinor - totalLiabilitiesMinor,
    liquidAssetsMinor: breakdown.liquidMinor,
    assumptions: [
      'Net Worth = Total Assets − Total Liabilities in the same currency.',
      ...breakdown.assumptions,
    ],
  };
}

export function calculateDebtRepaymentBurden(
  liabilities: readonly LiabilityPositionInput[],
  monthlyIncome: ExactMoney
): DebtBurdenResult {
  const currencyCode = monthlyIncome.currencyCode;
  let totalOutstandingMinor = 0n;
  let totalMonthlyPaymentsMinor = 0n;

  for (const l of liabilities) {
    if (l.currencyCode !== currencyCode) {
      throw new CurrencyMismatchError(currencyCode, l.currencyCode);
    }
    totalOutstandingMinor += l.outstandingMinor;
    totalMonthlyPaymentsMinor += l.monthlyPaymentMinor;
  }

  const debtToIncomePct =
    monthlyIncome.amountMinor > 0n
      ? formatExactRatio(totalMonthlyPaymentsMinor * 100n, monthlyIncome.amountMinor, 1)
      : null;

  return {
    currencyCode,
    totalOutstandingMinor,
    totalMonthlyPaymentsMinor,
    debtToIncomePct,
    assumptions: [
      'Debt-to-income ratio = Total Monthly Debt Repayments / Monthly Income.',
      'Payoff dates are intentionally not projected without full amortization terms.',
    ],
  };
}
