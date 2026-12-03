import { describe, expect, it } from 'vitest';
import { runRiskSimulation } from '@lifeguard/calculations';
import { useFinancialStore } from '../store/useFinancialStore';
import { formatMinorAmount, parseDisplayAmountToMinor } from '../utils/formatMoney';
import { computeFinancialSnapshot } from './financialSnapshot';

describe('Phase 4 MVP formatting and snapshot orchestration', () => {
  it('parses and formats MMK (exponent 2, display 0) and USD (exponent 2, display 2) accurately', () => {
    const mmkMinor = parseDisplayAmountToMinor('500,000', 'MMK');
    expect(mmkMinor).toBe(50000000n);
    expect(formatMinorAmount(mmkMinor!, 'MMK')).toBe('500,000 MMK');
    expect(formatMinorAmount(mmkMinor!, 'MMK', { hidden: true })).toBe('••••••');

    const usdMinor = parseDisplayAmountToMinor('100.50', 'USD');
    expect(usdMinor).toBe(10050n);
    expect(formatMinorAmount(usdMinor!, 'USD')).toBe('100.50 USD');

    const jpyMinor = parseDisplayAmountToMinor('1000', 'JPY');
    expect(jpyMinor).toBe(1000n);
    expect(formatMinorAmount(jpyMinor!, 'JPY')).toBe('1,000 JPY');

    // Reject too many decimals or invalid text
    expect(parseDisplayAmountToMinor('10.123', 'USD')).toBeNull();
    expect(parseDisplayAmountToMinor('-50', 'MMK')).toBeNull();
  });

  it('computes complete offline dashboard snapshot from store inputs', () => {
    const snap = computeFinancialSnapshot({
      currencyCode: 'MMK',
      incomes: [
        { amountMinor: 150000000n, currencyCode: 'MMK', frequency: 'monthly', isActive: true },
      ],
      expenses: [
        { amountMinor: 50000000n, currencyCode: 'MMK', expenseType: 'essential' },
        { amountMinor: 20000000n, currencyCode: 'MMK', expenseType: 'discretionary' },
      ],
      assets: [
        { estimatedValueMinor: 150000000n, currencyCode: 'MMK', liquidityType: 'liquid' },
        { estimatedValueMinor: 5000000000n, currencyCode: 'MMK', liquidityType: 'illiquid' },
      ],
      liabilities: [
        { outstandingMinor: 500000000n, monthlyPaymentMinor: 15000000n, currencyCode: 'MMK' },
      ],
      emergencyTargetMonths: 6,
    });

    expect(snap.cashflow.netCashflowMinor).toBe(80000000n);
    expect(snap.emergencyFund.coverageMonths).toBe('3.0');
    expect(snap.emergencyFund.targetAmountMinor).toBe(300000000n);
    expect(snap.emergencyFund.fundingGapMinor).toBe(150000000n);
    expect(snap.emergencyFund.progressPct).toBe(50);
    // Illiquid property excluded from liquid emergency savings
    expect(snap.assets.liquidMinor).toBe(150000000n);
    expect(snap.debtBurden.debtToIncomePct).toBe('10.0');
  });

  it('manages Phase 5 assets, liabilities, insurance policies, and append-only scenario snapshots', () => {
    const store = useFinancialStore.getState();
    store.clearAllFinancialData();

    store.addAsset({
      id: 'ast-1',
      name: 'Bank Savings',
      liquidityType: 'liquid',
      estimatedValueMinor: 200000000n,
      currencyCode: 'MMK',
    });
    store.addLiability({
      id: 'liab-1',
      name: 'Personal Loan',
      outstandingMinor: 50000000n,
      monthlyPaymentMinor: 10000000n,
      currencyCode: 'MMK',
    });
    store.addPolicy({
      id: 'pol-1',
      providerName: 'Lifeguard Insurer',
      policyName: 'Health Shield',
      coverageType: 'health',
      coverageAmountMinor: 500000000n,
      premiumMinor: 5000000n,
      currencyCode: 'MMK',
    });

    const sim = runRiskSimulation({
      scenarioType: 'job_loss',
      currencyCode: 'MMK',
      baselineMonthlyIncomeMinor: 100000000n,
      monthlyHouseholdExpensesMinor: 50000000n,
      availableLiquidSavingsMinor: 200000000n,
      incomeReductionPct: 100,
      durationMonths: 6,
    });

    store.saveScenarioSnapshot({
      id: 'snap-1',
      scenarioType: sim.scenarioType,
      savedAt: '2026-12-03',
      durationMonths: 6,
      incomeReductionPct: 100,
      estimatedRunwayMonths: sim.estimatedRunwayMonths,
      fundingGapMinor: sim.fundingGapMinor,
      currencyCode: 'MMK',
    });

    const updated = useFinancialStore.getState();
    expect(updated.assets).toHaveLength(1);
    expect(updated.liabilities).toHaveLength(1);
    expect(updated.policies).toHaveLength(1);
    expect(updated.savedScenarios).toHaveLength(1);
    expect(updated.savedScenarios[0]?.estimatedRunwayMonths).toBe('4.0');

    updated.clearAllFinancialData();
    expect(useFinancialStore.getState().assets).toHaveLength(0);
    expect(useFinancialStore.getState().policies).toHaveLength(0);
  });
});
