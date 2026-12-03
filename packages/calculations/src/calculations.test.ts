import { describe, expect, it } from 'vitest';
import fixtures from '../tests/fixtures/core-scenarios.json';
import {
  addMoney,
  calculateAssetBreakdown,
  calculateDebtRepaymentBurden,
  calculateEmergencyFund,
  calculateNetCashflow,
  calculateNetWorth,
  convertMoney,
  CurrencyMismatchError,
  money,
  runRiskSimulation,
} from './index';

describe('Financial Calculation Engine (Phase 3)', () => {
  it('enforces exact BigInt arithmetic and currency mismatch protection', () => {
    const a = money(50000000000n, 'MMK'); // 500,000,000 MMK
    const b = money(25000000000n, 'MMK'); // 250,000,000 MMK
    expect(addMoney(a, b).amountMinor).toBe(75000000000n);

    // Reject float
    expect(() => money(100.5, 'USD')).toThrow();

    // Reject mixing currencies without exchange rate snapshot
    expect(() => addMoney(money(10000, 'USD'), money(10000, 'MMK'))).toThrow(CurrencyMismatchError);

    // Explicit FX conversion: $100.50 USD -> MMK at 4500.25 (both exponent 2)
    const converted = convertMoney(
      money(10050, 'USD'),
      {
        baseCurrency: 'USD',
        targetCurrency: 'MMK',
        rateDecimal: '4500.25',
        rateDate: '2026-12-03',
        rateSource: 'User entered',
        isUserEntered: true,
      },
      2,
      2
    );
    expect(converted.currencyCode).toBe('MMK');
    expect(converted.amountMinor).toBe(45227513n); // 452,275.125 -> half-up 452,275.13
  });

  it('calculates multi-frequency income, irregular income, and negative cashflow accurately', () => {
    const summary = calculateNetCashflow(
      [
        { amountMinor: 100000000n, currencyCode: 'MMK', frequency: 'monthly', isActive: true },
        { amountMinor: 120000000n, currencyCode: 'MMK', frequency: 'yearly', isActive: true },
        { amountMinor: 50000000n, currencyCode: 'MMK', frequency: 'monthly', isActive: false },
        { amountMinor: 30000000n, currencyCode: 'MMK', frequency: 'irregular', isActive: true },
      ],
      [
        { amountMinor: 90000000n, currencyCode: 'MMK', expenseType: 'essential' },
        { amountMinor: 40000000n, currencyCode: 'MMK', expenseType: 'discretionary' },
      ],
      'MMK'
    );

    // 1,000,000 + 100,000 (yearly/12) + 0 (inactive) + 0 (irregular conservative) = 1,100,000 MMK
    expect(summary.monthlyIncomeMinor).toBe(110000000n);
    expect(summary.monthlyEssentialExpensesMinor).toBe(90000000n);
    expect(summary.monthlyDiscretionaryExpensesMinor).toBe(40000000n);
    expect(summary.netCashflowMinor).toBe(-20000000n); // negative cashflow preserved
  });

  it('handles zero essential expenses and zero savings without divide-by-zero', () => {
    const zeroExp = calculateEmergencyFund({
      monthlyEssentialExpenses: money(0, 'MMK'),
      availableEmergencySavings: money(100000000, 'MMK'),
      targetMonths: 6,
    });
    expect(zeroExp.coverageMonths).toBeNull();
    expect(zeroExp.targetAmountMinor).toBe(0n);

    const normal = calculateEmergencyFund({
      monthlyEssentialExpenses: money(50000000, 'MMK'),
      availableEmergencySavings: money(150000000, 'MMK'),
      targetMonths: 6,
    });
    expect(normal.targetAmountMinor).toBe(300000000n);
    expect(normal.fundingGapMinor).toBe(150000000n);
    expect(normal.coverageMonths).toBe('3.0');
    expect(normal.progressPct).toBe(50);
  });

  it('separates liquid vs illiquid assets, computes negative net worth, and debt burden', () => {
    const assets = [
      { estimatedValueMinor: 100000000n, currencyCode: 'MMK', liquidityType: 'liquid' as const },
      {
        estimatedValueMinor: 500000000n,
        estimatedSaleMinor: 420000000n,
        currencyCode: 'MMK',
        liquidityType: 'illiquid' as const,
      },
    ];
    const liabilities = [
      { outstandingMinor: 700000000n, monthlyPaymentMinor: 25000000n, currencyCode: 'MMK' },
    ];

    const breakdown = calculateAssetBreakdown(assets, 'MMK');
    expect(breakdown.liquidMinor).toBe(100000000n);
    expect(breakdown.illiquidMinor).toBe(500000000n);
    expect(breakdown.estimatedLiquidationTotalMinor).toBe(520000000n);

    const nw = calculateNetWorth(assets, liabilities, 'MMK');
    expect(nw.netWorthMinor).toBe(-100000000n);

    const burden = calculateDebtRepaymentBurden(liabilities, money(100000000, 'MMK'));
    expect(burden.debtToIncomePct).toBe('25.0');

    const zeroIncomeBurden = calculateDebtRepaymentBurden(liabilities, money(0, 'MMK'));
    expect(zeroIncomeBurden.debtToIncomePct).toBeNull();
  });

  it('matches all cross-language shared JSON risk simulation fixtures', () => {
    for (const tc of fixtures.riskScenarios) {
      const res = runRiskSimulation({
        scenarioType: tc.input.scenarioType as Parameters<typeof runRiskSimulation>[0]['scenarioType'],
        currencyCode: tc.input.currencyCode,
        baselineMonthlyIncomeMinor: BigInt(tc.input.baselineMonthlyIncomeMinor),
        monthlyHouseholdExpensesMinor: BigInt(tc.input.monthlyHouseholdExpensesMinor),
        availableLiquidSavingsMinor: BigInt(tc.input.availableLiquidSavingsMinor),
        incomeReductionPct: tc.input.incomeReductionPct,
        durationMonths: tc.input.durationMonths,
        oneTimeCostMinor: BigInt(tc.input.oneTimeCostMinor),
        otherMonthlyIncomeMinor: BigInt(tc.input.otherMonthlyIncomeMinor),
        userEnteredProtectionCoverageMinor: BigInt(tc.input.userEnteredProtectionCoverageMinor),
      });

      expect(res.isEstimate).toBe(true);
      expect(res.projectedMonthlyIncomeMinor.toString()).toBe(
        tc.expected.projectedMonthlyIncomeMinor
      );
      expect(res.monthlyDeficitMinor.toString()).toBe(tc.expected.monthlyDeficitMinor);
      expect(res.estimatedRunwayMonths).toBe(tc.expected.estimatedRunwayMonths);
      expect(res.fundingGapMinor.toString()).toBe(tc.expected.fundingGapMinor);
      expect(res.depletionTimeline).toHaveLength(tc.input.durationMonths);
      expect(res.assumptions.length).toBeGreaterThan(0);
    }
  });
});
