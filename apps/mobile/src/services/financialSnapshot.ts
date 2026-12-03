import {
  calculateAssetBreakdown,
  calculateDebtRepaymentBurden,
  calculateEmergencyFund,
  calculateNetCashflow,
  calculateNetWorth,
  money,
  type AssetBreakdownResult,
  type AssetPositionInput,
  type CashflowSummary,
  type DebtBurdenResult,
  type EmergencyFundResult,
  type IncomeSourceInput,
  type LiabilityPositionInput,
  type MonthlyExpenseInput,
  type NetWorthResult,
} from '@lifeguard/calculations';

export interface FinancialSnapshot {
  cashflow: CashflowSummary;
  emergencyFund: EmergencyFundResult;
  assets: AssetBreakdownResult;
  netWorth: NetWorthResult;
  debtBurden: DebtBurdenResult;
}

/**
 * Pure service orchestrator bridging app state / repositories to @lifeguard/calculations.
 * Ensures UI screens never compute financial formulas inline.
 */
export function computeFinancialSnapshot(params: {
  currencyCode: string;
  incomes: readonly IncomeSourceInput[];
  expenses: readonly MonthlyExpenseInput[];
  assets: readonly AssetPositionInput[];
  liabilities: readonly LiabilityPositionInput[];
  emergencyTargetMonths: number;
}): FinancialSnapshot {
  const { currencyCode, incomes, expenses, assets, liabilities, emergencyTargetMonths } = params;

  const cashflow = calculateNetCashflow(incomes, expenses, currencyCode);
  const assetBreakdown = calculateAssetBreakdown(assets, currencyCode);
  const emergencyFund = calculateEmergencyFund({
    monthlyEssentialExpenses: money(cashflow.monthlyEssentialExpensesMinor, currencyCode),
    availableEmergencySavings: money(assetBreakdown.liquidMinor, currencyCode),
    targetMonths: emergencyTargetMonths,
  });
  const netWorth = calculateNetWorth(assets, liabilities, currencyCode);
  const debtBurden = calculateDebtRepaymentBurden(
    liabilities,
    money(cashflow.monthlyIncomeMinor, currencyCode)
  );

  return {
    cashflow,
    emergencyFund,
    assets: assetBreakdown,
    netWorth,
    debtBurden,
  };
}
