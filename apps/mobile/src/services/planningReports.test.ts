import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFinancialStore } from '../store/useFinancialStore';
import { computeSavingsGoalProgress, simulateDebtPayoff } from '../utils/planning';
import {
  escapeCsvCell,
  exportCsvReportFile,
  exportPrintablePdfReportFile,
  generateMonthlyCsvReport,
  generateMonthlyHtmlReport,
  type NativeReportExportAdapter,
} from './reportExport';

describe('Debt Payoff Planner, Savings Goals & CSV/PDF Report Export', () => {
  afterEach(() => {
    useFinancialStore.getState().clearAllFinancialData();
  });

  it('compares Avalanche vs Snowball debt payoff accurately and accelerates with extra payments', () => {
    const liabilities = [
      {
        id: 'd-small',
        name: 'Personal Loan',
        outstandingMinor: 50000000n, // 500,000 MMK
        monthlyPaymentMinor: 5000000n,
        interestRateDecimal: '6.0',
        currencyCode: 'MMK' as const,
      },
      {
        id: 'd-high-apr',
        name: 'Credit Card',
        outstandingMinor: 100000000n, // 1,000,000 MMK
        monthlyPaymentMinor: 10000000n,
        interestRateDecimal: '24.0',
        currencyCode: 'MMK' as const,
      },
    ];

    const avalanche = simulateDebtPayoff({
      liabilities,
      currencyCode: 'MMK',
      strategy: 'avalanche',
      extraMonthlyMinor: 5000000n,
    });
    const snowball = simulateDebtPayoff({
      liabilities,
      currencyCode: 'MMK',
      strategy: 'snowball',
      extraMonthlyMinor: 5000000n,
    });

    expect(avalanche.capped).toBe(false);
    expect(snowball.capped).toBe(false);
    // Snowball knocks out the smaller balance first
    expect(snowball.payoffOrder[0]?.id).toBe('d-small');
    // Avalanche saves interest compared to Snowball
    expect(avalanche.totalInterestPaidMinor < snowball.totalInterestPaidMinor).toBe(true);

    // Higher extra payment reduces months to debt-free
    const accelerated = simulateDebtPayoff({
      liabilities,
      currencyCode: 'MMK',
      strategy: 'avalanche',
      extraMonthlyMinor: 20000000n,
    });
    expect(accelerated.monthsToDebtFree).toBeLessThan(avalanche.monthsToDebtFree);
  });

  it('tracks savings goal progress, required monthly savings, contributions, and snapshot persistence', () => {
    const store = useFinancialStore.getState();
    store.addSavingsGoal({
      id: 'goal-home',
      name: 'Home Downpayment',
      category: 'house',
      targetAmountMinor: 1000000000n,
      savedAmountMinor: 250000000n,
      currencyCode: 'MMK',
      targetDate: '2027-06-03',
    });

    store.contributeToSavingsGoal('goal-home', 150000000n);
    const updated = useFinancialStore.getState().savingsGoals[0]!;
    expect(updated.savedAmountMinor).toBe(400000000n);

    const prog = computeSavingsGoalProgress(updated, '2026-12-03');
    expect(prog.progressPct).toBe(40);
    expect(prog.remainingMinor).toBe(600000000n);
    expect(prog.monthsRemaining).toBe(7);
    expect(prog.requiredMonthlyMinor).toBeGreaterThan(0n);

    // Snapshot round-trip preserves BigInt savings goal amounts
    const json = useFinancialStore.getState().exportSnapshotJson();
    useFinancialStore.getState().clearAllFinancialData();
    useFinancialStore.getState().importSnapshotJson(json);
    expect(useFinancialStore.getState().savingsGoals[0]?.savedAmountMinor).toBe(400000000n);
  });

  it('generates formula-safe UTF-8 CSV and printable HTML/PDF reports and exports via native adapter', async () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('Rent, "Yangon"')).toBe('"Rent, ""Yangon"""');

    const reportInput = {
      displayName: 'Aung <Family>',
      householdName: 'Aung Household',
      periodLabel: 'Dec 2026',
      monthKey: '2026-12',
      currencyCode: 'MMK' as const,
      incomes: [
        {
          id: 'i1',
          name: 'Salary',
          incomeType: 'salary' as const,
          accountId: 'bank',
          amountMinor: 150000000n,
          currencyCode: 'MMK' as const,
          frequency: 'monthly' as const,
          isActive: true,
          date: '2026-12-01',
        },
      ],
      expenses: [
        {
          id: 'e1',
          description: 'Groceries, Market',
          category: 'food',
          accountId: 'cash',
          expenseType: 'essential' as const,
          amountMinor: 25000000n,
          currencyCode: 'MMK' as const,
          date: '2026-12-02',
        },
      ],
      transfers: [],
      assets: [],
      liabilities: [],
      savingsGoals: [
        {
          id: 'g1',
          name: 'Education Fund',
          category: 'education' as const,
          targetAmountMinor: 500000000n,
          savedAmountMinor: 250000000n,
          currencyCode: 'MMK' as const,
        },
      ],
    };

    const csv = generateMonthlyCsvReport(reportInput);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Groceries, Market"');
    expect(csv).toContain('Salary');

    const html = generateMonthlyHtmlReport(reportInput);
    expect(html).toContain('Lifeguard Finance — Financial Statement');
    // Escapes HTML entities in user input
    expect(html).toContain('Aung &lt;Family&gt;');
    expect(html).toContain('Education Fund');

    const writeAndShare = vi.fn(async (filename: string) => ({
      exported: true,
      method: 'native-share' as const,
      uri: `file:///cache/${filename}`,
    }));
    const adapter: NativeReportExportAdapter = { writeAndShare };

    const csvRes = await exportCsvReportFile(csv, 'report.csv', adapter);
    const pdfRes = await exportPrintablePdfReportFile(html, 'statement.html', adapter);

    expect(csvRes.exported).toBe(true);
    expect(pdfRes.exported).toBe(true);
    expect(writeAndShare).toHaveBeenCalledTimes(2);
  });
});
