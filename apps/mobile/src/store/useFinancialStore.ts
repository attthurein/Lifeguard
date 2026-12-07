import { create } from 'zustand';
import type {
  ExpenseType,
  IncomeType,
  LiquidityType,
  RecurrenceFrequency,
  ScenarioType,
  SupportedCurrencyCode,
} from '@lifeguard/contracts';
import { DEFAULT_ACCOUNTS, type PaymentAccountItem } from '../utils/accounts';
import {
  advanceRecurringDate,
  type MonthlyBudgetItem,
  type RecurringRuleItem,
} from '../utils/analytics';
import { DEFAULT_CATEGORIES, type CategoryItem, type CategoryKind } from '../utils/categories';
import type { SavingsGoalItem } from '../utils/planning';
import { SAMPLE_TEST_DATA } from '../utils/sampleSeedData';

export interface LocalIncomeItem {
  id: string;
  name: string;
  incomeType: IncomeType;
  accountId?: string;
  amountMinor: bigint;
  currencyCode: SupportedCurrencyCode;
  frequency: RecurrenceFrequency;
  isActive: boolean;
  date: string;
}

export interface LocalExpenseItem {
  id: string;
  description: string;
  category: string;
  accountId?: string;
  expenseType: ExpenseType;
  amountMinor: bigint;
  currencyCode: SupportedCurrencyCode;
  date: string;
}

export interface LocalTransferItem {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amountMinor: bigint;
  currencyCode: SupportedCurrencyCode;
  note?: string;
  date: string;
}

export interface LocalAssetItem {
  id: string;
  name: string;
  category?: string;
  liquidityType: LiquidityType;
  estimatedValueMinor: bigint;
  estimatedSaleMinor?: bigint;
  currencyCode: SupportedCurrencyCode;
}

export interface LocalLiabilityItem {
  id: string;
  name: string;
  category?: string;
  outstandingMinor: bigint;
  monthlyPaymentMinor: bigint;
  interestRateDecimal?: string;
  currencyCode: SupportedCurrencyCode;
}

export type InsuranceCoverageType =
  | 'life'
  | 'health'
  | 'disability'
  | 'critical_illness'
  | 'accident'
  | 'property'
  | 'other';

export interface LocalInsurancePolicy {
  id: string;
  providerName: string;
  policyName: string;
  policyNumber?: string;
  coverageType: InsuranceCoverageType;
  coverageAmountMinor: bigint;
  premiumMinor: bigint;
  paymentFrequency?: 'monthly' | 'quarterly' | 'yearly';
  currencyCode: SupportedCurrencyCode;
  startDate?: string;
  expiryDate?: string;
  beneficiary?: string;
  notes?: string;
  isPending?: boolean;
}

export interface SavedScenarioSnapshot {
  id: string;
  scenarioType: ScenarioType;
  savedAt: string;
  durationMonths: number;
  incomeReductionPct: number;
  estimatedRunwayMonths: string;
  fundingGapMinor: bigint;
  monthlyDeficitMinor?: bigint;
  oneTimeCostMinor?: bigint;
  protectionPayoutMinor?: bigint;
  currencyCode: SupportedCurrencyCode;
}

interface FinancialState {
  onboardingCompleted: boolean;
  displayName: string;
  countryCode: string;
  householdName: string;
  dependentsCount: number;
  currencyCode: SupportedCurrencyCode;
  emergencyTargetMonths: number;
  incomes: LocalIncomeItem[];
  expenses: LocalExpenseItem[];
  transfers: LocalTransferItem[];
  assets: LocalAssetItem[];
  liabilities: LocalLiabilityItem[];
  policies: LocalInsurancePolicy[];
  savedScenarios: SavedScenarioSnapshot[];
  categories: CategoryItem[];
  accounts: PaymentAccountItem[];
  budgets: MonthlyBudgetItem[];
  recurringRules: RecurringRuleItem[];
  savingsGoals: SavingsGoalItem[];
  customExchangeRates: Record<string, number>;
  showConsolidatedCurrencies: boolean;

  completeOnboarding: (data: {
    displayName: string;
    countryCode: string;
    householdName: string;
    dependentsCount: number;
    currencyCode: SupportedCurrencyCode;
  }) => void;
  setCurrencyCode: (currencyCode: SupportedCurrencyCode) => void;
  setExchangeRate: (fromCode: string, toCode: string, rate: number) => void;
  removeExchangeRate: (fromCode: string, toCode: string) => void;
  resetExchangeRates: () => void;
  setShowConsolidatedCurrencies: (enabled: boolean) => void;
  setEmergencyTargetMonths: (months: number) => void;
  addIncome: (item: LocalIncomeItem) => void;
  updateIncome: (id: string, patch: Partial<Omit<LocalIncomeItem, 'id'>>) => void;
  removeIncome: (id: string) => void;
  addExpense: (item: LocalExpenseItem) => void;
  updateExpense: (id: string, patch: Partial<Omit<LocalExpenseItem, 'id'>>) => void;
  removeExpense: (id: string) => void;
  addTransfer: (item: LocalTransferItem) => void;
  updateTransfer: (id: string, patch: Partial<Omit<LocalTransferItem, 'id'>>) => void;
  removeTransfer: (id: string) => void;
  upsertEmergencySavings: (amountMinor: bigint) => void;
  addAsset: (item: LocalAssetItem) => void;
  updateAsset: (id: string, patch: Partial<Omit<LocalAssetItem, 'id'>>) => void;
  removeAsset: (id: string) => void;
  addLiability: (item: LocalLiabilityItem) => void;
  updateLiability: (id: string, patch: Partial<Omit<LocalLiabilityItem, 'id'>>) => void;
  removeLiability: (id: string) => void;
  addPolicy: (item: LocalInsurancePolicy) => void;
  updatePolicy: (id: string, patch: Partial<Omit<LocalInsurancePolicy, 'id'>>) => void;
  removePolicy: (id: string) => void;
  saveScenarioSnapshot: (snapshot: SavedScenarioSnapshot) => void;
  removeScenarioSnapshot: (id: string) => void;
  addCustomCategory: (input: {
    label: string;
    kind: CategoryKind;
    defaultExpenseType?: ExpenseType;
  }) => void;
  removeCustomCategory: (id: string) => void;
  addCustomAccount: (label: string) => void;
  removeCustomAccount: (id: string) => void;
  upsertBudget: (budget: MonthlyBudgetItem) => void;
  removeBudget: (id: string) => void;
  addRecurringRule: (rule: RecurringRuleItem) => void;
  updateRecurringRule: (id: string, patch: Partial<Omit<RecurringRuleItem, 'id'>>) => void;
  removeRecurringRule: (id: string) => void;
  postRecurringRule: (id: string, postDate?: string) => boolean;
  addSavingsGoal: (goal: SavingsGoalItem) => void;
  updateSavingsGoal: (id: string, patch: Partial<Omit<SavingsGoalItem, 'id'>>) => void;
  contributeToSavingsGoal: (id: string, deltaMinor: bigint) => void;
  removeSavingsGoal: (id: string) => void;
  loadSampleTestData: () => void;
  clearSampleTestData: () => void;
  exportSnapshotJson: () => string;
  importSnapshotJson: (json: string) => void;
  resetOnboarding: () => void;
  clearAllFinancialData: () => void;
}

export const useFinancialStore = create<FinancialState>((set, get) => ({
  onboardingCompleted: false,
  displayName: '',
  countryCode: 'MM',
  householdName: 'My Household',
  dependentsCount: 0,
  currencyCode: 'MMK',
  emergencyTargetMonths: 6,
  incomes: [],
  expenses: [],
  transfers: [],
  assets: [],
  liabilities: [],
  policies: [],
  savedScenarios: [],
  categories: [...DEFAULT_CATEGORIES],
  accounts: [...DEFAULT_ACCOUNTS],
  budgets: [],
  recurringRules: [],
  savingsGoals: [],
  customExchangeRates: {},
  showConsolidatedCurrencies: false,

  completeOnboarding: (data) =>
    set({
      onboardingCompleted: true,
      displayName: data.displayName.trim(),
      countryCode: data.countryCode,
      householdName: data.householdName.trim() || 'My Household',
      dependentsCount: Math.max(0, data.dependentsCount),
      currencyCode: data.currencyCode,
    }),

  setCurrencyCode: (currencyCode) => set({ currencyCode }),
  setExchangeRate: (fromCode, toCode, rate) =>
    set((state) => {
      if (!Number.isFinite(rate) || rate <= 0) return state;
      const from = fromCode.toUpperCase();
      const to = toCode.toUpperCase();
      if (from === to) return state;
      const next = { ...state.customExchangeRates };
      delete next[`${to}->${from}`];
      next[`${from}->${to}`] = rate;
      return { customExchangeRates: next };
    }),
  removeExchangeRate: (fromCode, toCode) =>
    set((state) => {
      const from = fromCode.toUpperCase();
      const to = toCode.toUpperCase();
      const next = { ...state.customExchangeRates };
      delete next[`${from}->${to}`];
      delete next[`${to}->${from}`];
      return { customExchangeRates: next };
    }),
  resetExchangeRates: () => set({ customExchangeRates: {} }),
  setShowConsolidatedCurrencies: (showConsolidatedCurrencies) =>
    set({ showConsolidatedCurrencies }),
  setEmergencyTargetMonths: (months) =>
    set({ emergencyTargetMonths: Math.max(1, Math.min(36, Math.trunc(months))) }),

  addIncome: (item) => set((state) => ({ incomes: [item, ...state.incomes] })),
  updateIncome: (id, patch) =>
    set((state) => ({
      incomes: state.incomes.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })),
  removeIncome: (id) =>
    set((state) => ({ incomes: state.incomes.filter((item) => item.id !== id) })),

  addExpense: (item) => set((state) => ({ expenses: [item, ...state.expenses] })),
  updateExpense: (id, patch) =>
    set((state) => ({
      expenses: state.expenses.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })),
  removeExpense: (id) =>
    set((state) => ({ expenses: state.expenses.filter((item) => item.id !== id) })),

  addTransfer: (item) => set((state) => ({ transfers: [item, ...state.transfers] })),
  updateTransfer: (id, patch) =>
    set((state) => ({
      transfers: state.transfers.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })),
  removeTransfer: (id) =>
    set((state) => ({ transfers: state.transfers.filter((item) => item.id !== id) })),

  upsertEmergencySavings: (amountMinor) =>
    set((state) => {
      const existingIdx = state.assets.findIndex((a) => a.id === 'emergency-liquid-savings');
      const nextItem: LocalAssetItem = {
        id: 'emergency-liquid-savings',
        name: 'Emergency Savings',
        liquidityType: 'liquid',
        estimatedValueMinor: amountMinor,
        currencyCode: state.currencyCode,
      };
      if (existingIdx >= 0) {
        const copy = [...state.assets];
        copy[existingIdx] = nextItem;
        return { assets: copy };
      }
      return { assets: [nextItem, ...state.assets] };
    }),

  addAsset: (item) => set((state) => ({ assets: [item, ...state.assets] })),
  updateAsset: (id, patch) =>
    set((state) => ({
      assets: state.assets.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })),
  removeAsset: (id) =>
    set((state) => ({ assets: state.assets.filter((item) => item.id !== id) })),

  addLiability: (item) => set((state) => ({ liabilities: [item, ...state.liabilities] })),
  updateLiability: (id, patch) =>
    set((state) => ({
      liabilities: state.liabilities.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    })),
  removeLiability: (id) =>
    set((state) => ({ liabilities: state.liabilities.filter((item) => item.id !== id) })),

  addPolicy: (item) => set((state) => ({ policies: [item, ...state.policies] })),
  updatePolicy: (id, patch) =>
    set((state) => ({
      policies: state.policies.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })),
  removePolicy: (id) =>
    set((state) => ({ policies: state.policies.filter((item) => item.id !== id) })),

  saveScenarioSnapshot: (snapshot) =>
    set((state) => ({ savedScenarios: [snapshot, ...state.savedScenarios] })),
  removeScenarioSnapshot: (id) =>
    set((state) => ({
      savedScenarios: state.savedScenarios.filter((item) => item.id !== id),
    })),

  addCustomCategory: ({ label, kind, defaultExpenseType }) =>
    set((state) => {
      const slug = label
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      const key = slug || `custom_${Date.now()}`;
      const next: CategoryItem = {
        id: `cat-custom-${Date.now()}`,
        key,
        label: label.trim(),
        kind,
        defaultExpenseType: kind === 'expense' ? (defaultExpenseType ?? 'discretionary') : undefined,
        iconName: 'tag',
        tintColor: kind === 'income' ? '#38D9A9' : '#73A9FF',
        tintBg: kind === 'income' ? 'rgba(56, 217, 169, 0.16)' : 'rgba(115, 169, 255, 0.16)',
        isSystem: false,
      };
      return { categories: [...state.categories, next] };
    }),

  removeCustomCategory: (id) =>
    set((state) => ({
      // Protect system categories; historical transactions keep their stored category string safely.
      categories: state.categories.filter((c) => c.id !== id || c.isSystem),
    })),

  addCustomAccount: (label) =>
    set((state) => {
      const trimmed = label.trim();
      if (!trimmed) return state;
      const slug = trimmed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      const key = slug || `wallet_${Date.now()}`;
      const next: PaymentAccountItem = {
        id: `acc-custom-${Date.now()}`,
        key,
        label: trimmed,
        iconName: 'wallet',
        tintColor: '#A78BFA',
        tintBg: 'rgba(167, 139, 250, 0.16)',
        isSystem: false,
      };
      return { accounts: [...state.accounts, next] };
    }),

  removeCustomAccount: (id) =>
    set((state) => ({
      // Protect system accounts; historical transactions keep their stored accountId safely.
      accounts: state.accounts.filter((a) => a.id !== id || a.isSystem),
    })),

  upsertBudget: (budget) =>
    set((state) => {
      const idx = state.budgets.findIndex(
        (b) => b.categoryKey === budget.categoryKey && b.currencyCode === budget.currencyCode
      );
      if (idx >= 0) {
        const copy = [...state.budgets];
        copy[idx] = { ...copy[idx]!, limitMinor: budget.limitMinor };
        return { budgets: copy };
      }
      return { budgets: [budget, ...state.budgets] };
    }),

  removeBudget: (id) =>
    set((state) => ({
      budgets: state.budgets.filter((b) => b.id !== id),
    })),

  addRecurringRule: (rule) =>
    set((state) => ({
      recurringRules: [rule, ...state.recurringRules],
    })),

  updateRecurringRule: (id, patch) =>
    set((state) => ({
      recurringRules: state.recurringRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    })),

  removeRecurringRule: (id) =>
    set((state) => ({
      recurringRules: state.recurringRules.filter((r) => r.id !== id),
    })),

  postRecurringRule: (id, postDate) => {
    const state = get();
    const rule = state.recurringRules.find((r) => r.id === id);
    if (!rule) return false;
    const effectiveDate = postDate ?? rule.nextDueDate;
    const nextDueDate = advanceRecurringDate(rule.nextDueDate, rule.frequency);
    const validIncomeTypes: IncomeType[] = [
      'salary',
      'business',
      'freelance',
      'rental',
      'passive',
      'pension',
      'other',
    ];

    if (rule.kind === 'income') {
      const incomeType: IncomeType = validIncomeTypes.includes(rule.categoryKey as IncomeType)
        ? (rule.categoryKey as IncomeType)
        : 'other';
      set((s) => ({
        incomes: [
          {
            id: `inc-rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            name: rule.title,
            incomeType,
            accountId: rule.accountId,
            amountMinor: rule.amountMinor,
            currencyCode: rule.currencyCode,
            frequency: rule.frequency === 'weekly' ? 'weekly' : 'monthly',
            isActive: true,
            date: effectiveDate,
          },
          ...s.incomes,
        ],
        recurringRules: s.recurringRules.map((r) => (r.id === id ? { ...r, nextDueDate } : r)),
      }));
    } else {
      set((s) => ({
        expenses: [
          {
            id: `exp-rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            description: rule.title,
            category: rule.categoryKey,
            accountId: rule.accountId,
            expenseType: rule.expenseType ?? 'essential',
            amountMinor: rule.amountMinor,
            currencyCode: rule.currencyCode,
            date: effectiveDate,
          },
          ...s.expenses,
        ],
        recurringRules: s.recurringRules.map((r) => (r.id === id ? { ...r, nextDueDate } : r)),
      }));
    }
    return true;
  },

  addSavingsGoal: (goal) =>
    set((state) => ({
      savingsGoals: [goal, ...state.savingsGoals],
    })),

  updateSavingsGoal: (id, patch) =>
    set((state) => ({
      savingsGoals: state.savingsGoals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    })),

  contributeToSavingsGoal: (id, deltaMinor) =>
    set((state) => ({
      savingsGoals: state.savingsGoals.map((g) => {
        if (g.id !== id) return g;
        const nextSaved = g.savedAmountMinor + deltaMinor;
        return { ...g, savedAmountMinor: nextSaved > 0n ? nextSaved : 0n };
      }),
    })),

  removeSavingsGoal: (id) =>
    set((state) => ({
      savingsGoals: state.savingsGoals.filter((g) => g.id !== id),
    })),

  loadSampleTestData: () =>
    set((state) => {
      const hasProfileName = state.displayName.trim().length > 0;
      return {
        onboardingCompleted: true,
        displayName: hasProfileName ? state.displayName.trim() : SAMPLE_TEST_DATA.displayName,
        countryCode: hasProfileName ? state.countryCode : SAMPLE_TEST_DATA.countryCode,
        householdName:
          hasProfileName && state.householdName.trim()
            ? state.householdName.trim()
            : SAMPLE_TEST_DATA.householdName,
        dependentsCount: hasProfileName ? state.dependentsCount : SAMPLE_TEST_DATA.dependentsCount,
        currencyCode: SAMPLE_TEST_DATA.currencyCode,
        emergencyTargetMonths: SAMPLE_TEST_DATA.emergencyTargetMonths,
        incomes: [...SAMPLE_TEST_DATA.incomes],
        expenses: [...SAMPLE_TEST_DATA.expenses],
        transfers: [...SAMPLE_TEST_DATA.transfers],
        budgets: [...SAMPLE_TEST_DATA.budgets],
        recurringRules: [...SAMPLE_TEST_DATA.recurringRules],
        assets: [...SAMPLE_TEST_DATA.assets],
        liabilities: [...SAMPLE_TEST_DATA.liabilities],
        savingsGoals: [...SAMPLE_TEST_DATA.savingsGoals],
        policies: [...SAMPLE_TEST_DATA.policies],
        savedScenarios: [...SAMPLE_TEST_DATA.savedScenarios],
        customExchangeRates: {
          ...SAMPLE_TEST_DATA.customExchangeRates,
          ...state.customExchangeRates,
        },
      };
    }),

  clearSampleTestData: () =>
    set((state) => {
      const notSample = <T extends { id: string }>(arr: T[]) =>
        arr.filter((item) => !item.id.startsWith('sample-'));
      const sampleEmergencyAssetName = SAMPLE_TEST_DATA.assets[0]?.name;
      return {
        incomes: notSample(state.incomes),
        expenses: notSample(state.expenses),
        transfers: notSample(state.transfers),
        budgets: notSample(state.budgets),
        recurringRules: notSample(state.recurringRules),
        assets: state.assets.filter(
          (a) =>
            !a.id.startsWith('sample-') &&
            !(a.id === 'emergency-liquid-savings' && a.name === sampleEmergencyAssetName)
        ),
        liabilities: notSample(state.liabilities),
        savingsGoals: notSample(state.savingsGoals),
        policies: notSample(state.policies),
        savedScenarios: notSample(state.savedScenarios),
      };
    }),

  exportSnapshotJson: () => {
    const s = get();
    return JSON.stringify(
      {
        onboardingCompleted: s.onboardingCompleted,
        displayName: s.displayName,
        countryCode: s.countryCode,
        householdName: s.householdName,
        dependentsCount: s.dependentsCount,
        currencyCode: s.currencyCode,
        emergencyTargetMonths: s.emergencyTargetMonths,
        incomes: s.incomes,
        expenses: s.expenses,
        transfers: s.transfers,
        assets: s.assets,
        liabilities: s.liabilities,
        policies: s.policies,
        savedScenarios: s.savedScenarios,
        categories: s.categories,
        accounts: s.accounts,
        budgets: s.budgets,
        recurringRules: s.recurringRules,
        savingsGoals: s.savingsGoals,
        customExchangeRates: s.customExchangeRates,
        showConsolidatedCurrencies: s.showConsolidatedCurrencies,
      },
      (_k, v) => (typeof v === 'bigint' ? v.toString() : v)
    );
  },

  importSnapshotJson: (json: string) => {
    const data = JSON.parse(json) as Record<string, unknown>;
    const toBigInt = (v: unknown) => BigInt(String(v ?? '0'));
    const toOptionalBigInt = (v: unknown) =>
      v !== undefined && v !== null ? BigInt(String(v)) : undefined;
    const rawIncomes = Array.isArray(data.incomes) ? data.incomes : [];
    const rawExpenses = Array.isArray(data.expenses) ? data.expenses : [];
    const rawTransfers = Array.isArray(data.transfers) ? data.transfers : [];
    const rawAssets = Array.isArray(data.assets) ? data.assets : [];
    const rawLiabilities = Array.isArray(data.liabilities) ? data.liabilities : [];
    const rawPolicies = Array.isArray(data.policies) ? data.policies : [];
    const rawScenarios = Array.isArray(data.savedScenarios) ? data.savedScenarios : [];
    const rawCategories = Array.isArray(data.categories) ? (data.categories as CategoryItem[]) : null;
    const rawAccounts = Array.isArray(data.accounts) ? (data.accounts as PaymentAccountItem[]) : null;
    const rawBudgets = Array.isArray(data.budgets) ? data.budgets : [];
    const rawRecurring = Array.isArray(data.recurringRules) ? data.recurringRules : [];
    const rawGoals = Array.isArray(data.savingsGoals) ? data.savingsGoals : [];
    const rawRates =
      data.customExchangeRates &&
      typeof data.customExchangeRates === 'object' &&
      !Array.isArray(data.customExchangeRates)
        ? Object.fromEntries(
            Object.entries(data.customExchangeRates as Record<string, unknown>).filter(
              ([, v]) => typeof v === 'number' && Number.isFinite(v) && v > 0
            ) as Array<[string, number]>
          )
        : {};

    set({
      onboardingCompleted:
        typeof data.onboardingCompleted === 'boolean' ? data.onboardingCompleted : true,
      displayName: typeof data.displayName === 'string' ? data.displayName : '',
      countryCode: typeof data.countryCode === 'string' ? data.countryCode : 'MM',
      householdName: typeof data.householdName === 'string' ? data.householdName : 'My Household',
      dependentsCount: typeof data.dependentsCount === 'number' ? data.dependentsCount : 0,
      currencyCode: (data.currencyCode as SupportedCurrencyCode) || 'MMK',
      emergencyTargetMonths:
        typeof data.emergencyTargetMonths === 'number' ? data.emergencyTargetMonths : 6,
      incomes: rawIncomes.map((i: Record<string, unknown>) => ({
        ...(i as unknown as LocalIncomeItem),
        amountMinor: toBigInt(i.amountMinor),
      })),
      expenses: rawExpenses.map((e: Record<string, unknown>) => ({
        ...(e as unknown as LocalExpenseItem),
        amountMinor: toBigInt(e.amountMinor),
      })),
      transfers: rawTransfers.map((tr: Record<string, unknown>) => ({
        ...(tr as unknown as LocalTransferItem),
        amountMinor: toBigInt(tr.amountMinor),
      })),
      assets: rawAssets.map((a: Record<string, unknown>) => ({
        ...(a as unknown as LocalAssetItem),
        estimatedValueMinor: toBigInt(a.estimatedValueMinor),
        estimatedSaleMinor: toOptionalBigInt(a.estimatedSaleMinor),
      })),
      liabilities: rawLiabilities.map((l: Record<string, unknown>) => ({
        ...(l as unknown as LocalLiabilityItem),
        outstandingMinor: toBigInt(l.outstandingMinor),
        monthlyPaymentMinor: toBigInt(l.monthlyPaymentMinor),
      })),
      policies: rawPolicies.map((p: Record<string, unknown>) => ({
        ...(p as unknown as LocalInsurancePolicy),
        coverageAmountMinor: toBigInt(p.coverageAmountMinor),
        premiumMinor: toBigInt(p.premiumMinor),
      })),
      savedScenarios: rawScenarios.map((sc: Record<string, unknown>) => ({
        ...(sc as unknown as SavedScenarioSnapshot),
        fundingGapMinor: toBigInt(sc.fundingGapMinor),
        monthlyDeficitMinor: toOptionalBigInt(sc.monthlyDeficitMinor),
        oneTimeCostMinor: toOptionalBigInt(sc.oneTimeCostMinor),
        protectionPayoutMinor: toOptionalBigInt(sc.protectionPayoutMinor),
      })),
      categories: rawCategories && rawCategories.length > 0 ? rawCategories : [...DEFAULT_CATEGORIES],
      accounts: rawAccounts && rawAccounts.length > 0 ? rawAccounts : [...DEFAULT_ACCOUNTS],
      budgets: rawBudgets.map((b: Record<string, unknown>) => ({
        ...(b as unknown as MonthlyBudgetItem),
        limitMinor: toBigInt(b.limitMinor),
      })),
      recurringRules: rawRecurring.map((r: Record<string, unknown>) => ({
        ...(r as unknown as RecurringRuleItem),
        amountMinor: toBigInt(r.amountMinor),
      })),
      savingsGoals: rawGoals.map((g: Record<string, unknown>) => ({
        ...(g as unknown as SavingsGoalItem),
        targetAmountMinor: toBigInt(g.targetAmountMinor),
        savedAmountMinor: toBigInt(g.savedAmountMinor),
      })),
      customExchangeRates: rawRates,
      showConsolidatedCurrencies:
        typeof data.showConsolidatedCurrencies === 'boolean'
          ? data.showConsolidatedCurrencies
          : false,
    });
  },

  resetOnboarding: () => set({ onboardingCompleted: false }),
  clearAllFinancialData: () =>
    set({
      incomes: [],
      expenses: [],
      transfers: [],
      assets: [],
      liabilities: [],
      policies: [],
      savedScenarios: [],
      budgets: [],
      recurringRules: [],
      savingsGoals: [],
    }),
}));
