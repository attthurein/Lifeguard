import type {
  LocalAssetItem,
  LocalExpenseItem,
  LocalIncomeItem,
  LocalInsurancePolicy,
  LocalLiabilityItem,
  LocalTransferItem,
  SavedScenarioSnapshot,
} from '../store/useFinancialStore';
import type { MonthlyBudgetItem, RecurringRuleItem } from './analytics';
import type { SavingsGoalItem } from './planning';

/**
 * 3-month realistic Myanmar household sample dataset (Oct 2026 – Dec 2026)
 * covering every implemented feature for preview & testing.
 * Amounts are stored in exact BigInt minor units (MMK exponent = 2, displayed with 0 decimals).
 */
export const SAMPLE_TEST_DATA = {
  displayName: 'Aung Aung (Sample)',
  countryCode: 'MM',
  householdName: 'Aung Family',
  dependentsCount: 2,
  currencyCode: 'MMK' as const,
  emergencyTargetMonths: 6,
  customExchangeRates: {
    'USD->MMK': 4500,
    'THB->MMK': 130,
  } as Record<string, number>,
  incomes: [
    // December 2026
    {
      id: 'sample-inc-usd-1',
      name: 'Remote Consulting (USD)',
      incomeType: 'freelance',
      accountId: 'bank',
      amountMinor: 40_000n, // 400.00 USD
      currencyCode: 'USD',
      frequency: 'monthly',
      isActive: true,
      date: '2026-12-03',
    },
    {
      id: 'sample-inc-dec-1',
      name: 'Main Salary',
      incomeType: 'salary',
      accountId: 'bank',
      amountMinor: 150_000_000n, // 1,500,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-12-01',
    },
    {
      id: 'sample-inc-dec-2',
      name: 'Freelance Consulting',
      incomeType: 'freelance',
      accountId: 'kpay',
      amountMinor: 35_000_000n, // 350,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-12-02',
    },
    // November 2026
    {
      id: 'sample-inc-nov-1',
      name: 'Main Salary',
      incomeType: 'salary',
      accountId: 'bank',
      amountMinor: 150_000_000n, // 1,500,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-11-01',
    },
    {
      id: 'sample-inc-nov-2',
      name: 'Freelance UI Project',
      incomeType: 'freelance',
      accountId: 'kpay',
      amountMinor: 42_000_000n, // 420,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-11-15',
    },
    {
      id: 'sample-inc-nov-3',
      name: 'Online Shop Profit',
      incomeType: 'business',
      accountId: 'wavepay',
      amountMinor: 18_000_000n, // 180,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-11-24',
    },
    // October 2026
    {
      id: 'sample-inc-oct-1',
      name: 'Main Salary',
      incomeType: 'salary',
      accountId: 'bank',
      amountMinor: 145_000_000n, // 1,450,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-10-01',
    },
    {
      id: 'sample-inc-oct-2',
      name: 'Freelance Consulting',
      incomeType: 'freelance',
      accountId: 'kpay',
      amountMinor: 28_000_000n, // 280,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-10-14',
    },
  ] satisfies LocalIncomeItem[],

  expenses: [
    // December 2026
    {
      id: 'sample-exp-dec-1',
      description: 'House Rent',
      category: 'housing',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 45_000_000n, // 450,000 MMK
      currencyCode: 'MMK',
      date: '2026-12-01',
    },
    {
      id: 'sample-exp-dec-2',
      description: 'Family Groceries & Food',
      category: 'food',
      accountId: 'cash',
      expenseType: 'essential',
      amountMinor: 35_000_000n, // 350,000 MMK (88% of 400k budget -> Warning)
      currencyCode: 'MMK',
      date: '2026-12-02',
    },
    {
      id: 'sample-exp-dec-3',
      description: 'Electricity & Fiber Internet',
      category: 'utilities',
      accountId: 'kpay',
      expenseType: 'essential',
      amountMinor: 10_000_000n, // 100,000 MMK (67% of 150k budget -> Safe)
      currencyCode: 'MMK',
      date: '2026-12-02',
    },
    {
      id: 'sample-exp-dec-4',
      description: 'Fuel & Daily Commute',
      category: 'transportation',
      accountId: 'wavepay',
      expenseType: 'essential',
      amountMinor: 6_000_000n, // 60,000 MMK
      currencyCode: 'MMK',
      date: '2026-12-02',
    },
    {
      id: 'sample-exp-dec-5',
      description: 'Parents Healthcare Support',
      category: 'healthcare',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 10_000_000n, // 100,000 MMK
      currencyCode: 'MMK',
      date: '2026-12-03',
    },
    {
      id: 'sample-exp-dec-6',
      description: 'Dining & Entertainment',
      category: 'entertainment',
      accountId: 'kpay',
      expenseType: 'discretionary',
      amountMinor: 15_000_000n, // 150,000 MMK (125% of 120k budget -> Exceeded)
      currencyCode: 'MMK',
      date: '2026-12-03',
    },

    // November 2026
    {
      id: 'sample-exp-thb-1',
      description: 'Bangkok Medical Checkup (THB)',
      category: 'healthcare',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 350_000n, // 3,500.00 THB
      currencyCode: 'THB',
      date: '2026-11-20',
    },
    {
      id: 'sample-exp-nov-1',
      description: 'House Rent',
      category: 'housing',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 45_000_000n,
      currencyCode: 'MMK',
      date: '2026-11-01',
    },
    {
      id: 'sample-exp-nov-2',
      description: 'Family Groceries & Market',
      category: 'food',
      accountId: 'cash',
      expenseType: 'essential',
      amountMinor: 38_000_000n,
      currencyCode: 'MMK',
      date: '2026-11-08',
    },
    {
      id: 'sample-exp-nov-3',
      description: 'Electricity & Internet',
      category: 'utilities',
      accountId: 'kpay',
      expenseType: 'essential',
      amountMinor: 11_500_000n,
      currencyCode: 'MMK',
      date: '2026-11-10',
    },
    {
      id: 'sample-exp-nov-4',
      description: 'Kids School Tuition',
      category: 'education',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 22_000_000n,
      currencyCode: 'MMK',
      date: '2026-11-12',
    },
    {
      id: 'sample-exp-nov-5',
      description: 'Fuel & Grab Rides',
      category: 'transportation',
      accountId: 'wavepay',
      expenseType: 'essential',
      amountMinor: 8_500_000n,
      currencyCode: 'MMK',
      date: '2026-11-18',
    },
    {
      id: 'sample-exp-nov-6',
      description: 'Tazaungdaing Shopping & Gifts',
      category: 'shopping',
      accountId: 'kpay',
      expenseType: 'discretionary',
      amountMinor: 24_000_000n,
      currencyCode: 'MMK',
      date: '2026-11-22',
    },
    {
      id: 'sample-exp-nov-7',
      description: 'Family Weekend Dinner',
      category: 'entertainment',
      accountId: 'kpay',
      expenseType: 'discretionary',
      amountMinor: 9_500_000n,
      currencyCode: 'MMK',
      date: '2026-11-28',
    },

    // October 2026
    {
      id: 'sample-exp-oct-1',
      description: 'House Rent',
      category: 'housing',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 45_000_000n,
      currencyCode: 'MMK',
      date: '2026-10-01',
    },
    {
      id: 'sample-exp-oct-2',
      description: 'Monthly Groceries',
      category: 'food',
      accountId: 'cash',
      expenseType: 'essential',
      amountMinor: 34_000_000n,
      currencyCode: 'MMK',
      date: '2026-10-06',
    },
    {
      id: 'sample-exp-oct-3',
      description: 'Utilities & Mobile Data',
      category: 'utilities',
      accountId: 'kpay',
      expenseType: 'essential',
      amountMinor: 9_800_000n,
      currencyCode: 'MMK',
      date: '2026-10-09',
    },
    {
      id: 'sample-exp-oct-4',
      description: 'Dental Checkup',
      category: 'healthcare',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 16_000_000n,
      currencyCode: 'MMK',
      date: '2026-10-15',
    },
    {
      id: 'sample-exp-oct-5',
      description: 'Fuel & Car Service',
      category: 'transportation',
      accountId: 'wavepay',
      expenseType: 'essential',
      amountMinor: 12_000_000n,
      currencyCode: 'MMK',
      date: '2026-10-20',
    },
    {
      id: 'sample-exp-oct-6',
      description: 'Thadingyut Family Outing',
      category: 'entertainment',
      accountId: 'kpay',
      expenseType: 'discretionary',
      amountMinor: 18_000_000n,
      currencyCode: 'MMK',
      date: '2026-10-25',
    },
  ] satisfies LocalExpenseItem[],

  transfers: [
    {
      id: 'sample-tr-dec-1',
      fromAccountId: 'bank',
      toAccountId: 'cash',
      amountMinor: 40_000_000n, // 400,000 MMK
      currencyCode: 'MMK',
      note: 'ATM Cash Withdrawal',
      date: '2026-12-01',
    },
    {
      id: 'sample-tr-nov-1',
      fromAccountId: 'bank',
      toAccountId: 'cash',
      amountMinor: 45_000_000n, // 450,000 MMK
      currencyCode: 'MMK',
      note: 'Monthly Household Cash',
      date: '2026-11-02',
    },
    {
      id: 'sample-tr-nov-2',
      fromAccountId: 'bank',
      toAccountId: 'kpay',
      amountMinor: 20_000_000n, // 200,000 MMK
      currencyCode: 'MMK',
      note: 'KBZPay Wallet Top-Up',
      date: '2026-11-16',
    },
    {
      id: 'sample-tr-oct-1',
      fromAccountId: 'bank',
      toAccountId: 'cash',
      amountMinor: 35_000_000n, // 350,000 MMK
      currencyCode: 'MMK',
      note: 'ATM Withdrawal',
      date: '2026-10-03',
    },
    {
      id: 'sample-tr-oct-2',
      fromAccountId: 'kpay',
      toAccountId: 'wavepay',
      amountMinor: 15_000_000n, // 150,000 MMK
      currencyCode: 'MMK',
      note: 'WavePay Top-Up',
      date: '2026-10-18',
    },
  ] satisfies LocalTransferItem[],

  budgets: [
    {
      id: 'sample-bud-food-MMK',
      categoryKey: 'food',
      limitMinor: 40_000_000n, // 400,000 MMK (Dec 88% -> Warning)
      currencyCode: 'MMK',
    },
    {
      id: 'sample-bud-entertainment-MMK',
      categoryKey: 'entertainment',
      limitMinor: 12_000_000n, // 120,000 MMK (Dec 125% -> Exceeded)
      currencyCode: 'MMK',
    },
    {
      id: 'sample-bud-utilities-MMK',
      categoryKey: 'utilities',
      limitMinor: 15_000_000n, // 150,000 MMK (Dec 67% -> Safe)
      currencyCode: 'MMK',
    },
    {
      id: 'sample-bud-transportation-MMK',
      categoryKey: 'transportation',
      limitMinor: 10_000_000n, // 100,000 MMK (Dec 60% -> Safe)
      currencyCode: 'MMK',
    },
  ] satisfies MonthlyBudgetItem[],

  recurringRules: [
    {
      id: 'sample-rec-1',
      kind: 'expense',
      title: 'Fiber Internet Bill',
      categoryKey: 'utilities',
      accountId: 'kpay',
      expenseType: 'essential',
      amountMinor: 4_500_000n, // 45,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      nextDueDate: '2026-12-03', // Due today -> shows Due Banner for 1-tap Post
      isActive: true,
    },
    {
      id: 'sample-rec-2',
      kind: 'expense',
      title: 'House Rent',
      categoryKey: 'housing',
      accountId: 'bank',
      expenseType: 'essential',
      amountMinor: 45_000_000n, // 450,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      nextDueDate: '2027-01-01',
      isActive: true,
    },
    {
      id: 'sample-rec-3',
      kind: 'income',
      title: 'Main Salary',
      categoryKey: 'salary',
      accountId: 'bank',
      amountMinor: 150_000_000n, // 1,500,000 MMK
      currencyCode: 'MMK',
      frequency: 'monthly',
      nextDueDate: '2027-01-01',
      isActive: true,
    },
    {
      id: 'sample-rec-4',
      kind: 'expense',
      title: 'Weekly Market Groceries',
      categoryKey: 'food',
      accountId: 'cash',
      expenseType: 'essential',
      amountMinor: 8_500_000n, // 85,000 MMK
      currencyCode: 'MMK',
      frequency: 'weekly',
      nextDueDate: '2026-12-10',
      isActive: true,
    },
  ] satisfies RecurringRuleItem[],

  assets: [
    {
      id: 'sample-ast-1',
      name: 'Emergency Bank Savings',
      category: 'cash_bank',
      liquidityType: 'liquid',
      estimatedValueMinor: 650_000_000n, // 6,500,000 MMK
      currencyCode: 'MMK',
    },
    {
      id: 'sample-ast-usd-1',
      name: 'USD Foreign Currency Savings',
      category: 'cash_bank',
      liquidityType: 'liquid',
      estimatedValueMinor: 120_000n, // 1,200.00 USD
      currencyCode: 'USD',
    },
    {
      id: 'sample-ast-2',
      name: 'Fixed Deposit & Gold',
      category: 'gold_jewelry',
      liquidityType: 'semi_liquid',
      estimatedValueMinor: 800_000_000n, // 8,000,000 MMK
      estimatedSaleMinor: 760_000_000n, // 7,600,000 MMK
      currencyCode: 'MMK',
    },
    {
      id: 'sample-ast-3',
      name: 'Family Apartment',
      category: 'property',
      liquidityType: 'illiquid',
      estimatedValueMinor: 12_000_000_000n, // 120,000,000 MMK
      estimatedSaleMinor: 10_800_000_000n, // 108,000,000 MMK
      currencyCode: 'MMK',
    },
    {
      id: 'sample-ast-4',
      name: 'Family Sedan',
      category: 'vehicle',
      liquidityType: 'illiquid',
      estimatedValueMinor: 2_800_000_000n, // 28,000,000 MMK
      estimatedSaleMinor: 2_400_000_000n, // 24,000,000 MMK
      currencyCode: 'MMK',
    },
  ] satisfies LocalAssetItem[],

  liabilities: [
    {
      id: 'sample-liab-1',
      name: 'Housing Loan',
      category: 'housing_loan',
      outstandingMinor: 3_500_000_000n, // 35,000,000 MMK
      monthlyPaymentMinor: 35_000_000n, // 350,000 MMK
      interestRateDecimal: '10.5',
      currencyCode: 'MMK',
    },
    {
      id: 'sample-liab-2',
      name: 'Vehicle Loan',
      category: 'vehicle_loan',
      outstandingMinor: 450_000_000n, // 4,500,000 MMK
      monthlyPaymentMinor: 15_000_000n, // 150,000 MMK
      interestRateDecimal: '12.0',
      currencyCode: 'MMK',
    },
    {
      id: 'sample-liab-3',
      name: 'Credit Card Balance',
      category: 'credit_card',
      outstandingMinor: 120_000_000n, // 1,200,000 MMK
      monthlyPaymentMinor: 8_000_000n, // 80,000 MMK
      interestRateDecimal: '22.0',
      currencyCode: 'MMK',
    },
  ] satisfies LocalLiabilityItem[],

  savingsGoals: [
    {
      id: 'sample-goal-1',
      name: 'Children Education Fund',
      category: 'education',
      targetAmountMinor: 1_000_000_000n, // 10,000,000 MMK
      savedAmountMinor: 420_000_000n, // 4,200,000 MMK (42%)
      currencyCode: 'MMK',
      targetDate: '2028-06-01',
    },
    {
      id: 'sample-goal-2',
      name: 'Family Trip — Ngapali',
      category: 'travel',
      targetAmountMinor: 250_000_000n, // 2,500,000 MMK
      savedAmountMinor: 180_000_000n, // 1,800,000 MMK (72%)
      currencyCode: 'MMK',
      targetDate: '2027-04-15',
    },
    {
      id: 'sample-goal-3',
      name: 'Work Laptop Upgrade',
      category: 'business',
      targetAmountMinor: 150_000_000n, // 1,500,000 MMK
      savedAmountMinor: 150_000_000n, // 1,500,000 MMK (100% Completed)
      currencyCode: 'MMK',
    },
  ] satisfies SavingsGoalItem[],

  policies: [
    {
      id: 'sample-pol-1',
      providerName: 'Myanmar Health Assurance',
      policyName: 'Family Health Shield',
      policyNumber: 'MHA-2026-4418',
      coverageType: 'health',
      coverageAmountMinor: 1_500_000_000n, // 15,000,000 MMK
      premiumMinor: 45_000_000n, // 450,000 MMK
      paymentFrequency: 'yearly',
      currencyCode: 'MMK',
      startDate: '2026-06-30',
      expiryDate: '2027-06-30', // Active
      beneficiary: 'Aung Family',
      notes: 'Covers inpatient hospitalization up to annual limit.',
    },
    {
      id: 'sample-pol-2',
      providerName: 'Lifeguard Life Partner',
      policyName: 'Term Life Protection',
      policyNumber: 'LLP-2025-8821',
      coverageType: 'life',
      coverageAmountMinor: 5_000_000_000n, // 50,000,000 MMK
      premiumMinor: 60_000_000n, // 600,000 MMK
      paymentFrequency: 'yearly',
      currencyCode: 'MMK',
      startDate: '2025-12-31',
      expiryDate: '2027-01-15', // Expiring Soon (within 60 days)
      beneficiary: 'Su Su (Spouse)',
      notes: '10-year level term life protection.',
    },
    {
      id: 'sample-pol-3',
      providerName: 'Yangon General Insurance',
      policyName: 'Personal Accident Cover',
      policyNumber: 'YGI-2025-1102',
      coverageType: 'accident',
      coverageAmountMinor: 1_000_000_000n, // 10,000,000 MMK
      premiumMinor: 12_000_000n, // 120,000 MMK
      paymentFrequency: 'yearly',
      currencyCode: 'MMK',
      startDate: '2025-10-15',
      expiryDate: '2026-10-15', // Expired (for filter demo)
      beneficiary: 'Aung Family',
      notes: 'Expired — needs renewal review.',
    },
  ] satisfies LocalInsurancePolicy[],

  savedScenarios: [
    {
      id: 'sample-scen-1',
      scenarioType: 'job_loss',
      savedAt: '2026-12-03',
      durationMonths: 6,
      incomeReductionPct: 100,
      estimatedRunwayMonths: '4.8',
      fundingGapMinor: 160_000_000n, // 1,600,000 MMK
      monthlyDeficitMinor: 135_000_000n,
      oneTimeCostMinor: 0n,
      protectionPayoutMinor: 0n,
      currencyCode: 'MMK',
    },
    {
      id: 'sample-scen-2',
      scenarioType: 'medical_emergency',
      savedAt: '2026-11-20',
      durationMonths: 4,
      incomeReductionPct: 50,
      estimatedRunwayMonths: '6.0',
      fundingGapMinor: 0n,
      monthlyDeficitMinor: 40_000_000n,
      oneTimeCostMinor: 150_000_000n,
      protectionPayoutMinor: 100_000_000n,
      currencyCode: 'MMK',
    },
  ] satisfies SavedScenarioSnapshot[],
};
