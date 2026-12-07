import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Pencil, Search, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { ExpenseType, IncomeType, SupportedCurrencyCode } from '@lifeguard/contracts';
import { calculateNetCashflow } from '@lifeguard/calculations';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { Card } from '../../src/components/Card';
import { CategoryIcon } from '../../src/components/CategoryIcon';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { DateField } from '../../src/components/DateField';
import { FormInput } from '../../src/components/FormInput';
import { IncomeExpenseBar } from '../../src/components/IncomeExpenseBar';
import { MoneyAmount } from '../../src/components/MoneyAmount';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import {
  SelectDropdown,
  type SelectDropdownOption,
} from '../../src/components/SelectDropdown';
import { AnalyticsChartsCard } from '../../src/features/activity/AnalyticsChartsCard';
import { BudgetSection } from '../../src/features/activity/BudgetSection';
import { RecurringSection } from '../../src/features/activity/RecurringSection';
import { useAppStore } from '../../src/store/useAppStore';
import {
  useFinancialStore,
  type LocalExpenseItem,
  type LocalIncomeItem,
  type LocalTransferItem,
} from '../../src/store/useFinancialStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  calculateAccountBalances,
  DEFAULT_ACCOUNT_KEY,
  type PaymentAccountItem,
} from '../../src/utils/accounts';
import {
  formatMonthKeyLabel,
  getCurrentMonthKey,
  getMonthKey,
  shiftMonthKey,
} from '../../src/utils/analytics';
import type { CategoryItem } from '../../src/utils/categories';
import { minorAmountToInputString, parseDisplayAmountToMinor } from '../../src/utils/formatMoney';
import { ISO_CURRENCY_DROPDOWN_OPTIONS } from '../../src/utils/multiCurrency';

type ActivityFilter = 'all' | 'income' | 'expense' | 'transfer';
type ActivitySection = 'records' | 'analytics' | 'plan';

export default function ActivityScreen() {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const incomes = useFinancialStore((s) => s.incomes);
  const expenses = useFinancialStore((s) => s.expenses);
  const transfers = useFinancialStore((s) => s.transfers);
  const categories = useFinancialStore((s) => s.categories);
  const accounts = useFinancialStore((s) => s.accounts);
  const addIncome = useFinancialStore((s) => s.addIncome);
  const updateIncome = useFinancialStore((s) => s.updateIncome);
  const removeIncome = useFinancialStore((s) => s.removeIncome);
  const addExpense = useFinancialStore((s) => s.addExpense);
  const updateExpense = useFinancialStore((s) => s.updateExpense);
  const removeExpense = useFinancialStore((s) => s.removeExpense);
  const addTransfer = useFinancialStore((s) => s.addTransfer);
  const updateTransfer = useFinancialStore((s) => s.updateTransfer);
  const removeTransfer = useFinancialStore((s) => s.removeTransfer);

  const [activeSection, setActiveSection] = useState<ActivitySection>('records');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(null);
  const [selectedAccountKey, setSelectedAccountKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalMode, setModalMode] = useState<'none' | 'income' | 'expense' | 'transfer'>('none');
  const [openDropdown, setOpenDropdown] = useState<
    'none' | 'account' | 'category' | 'fromAccount' | 'toAccount' | 'filterCategory' | 'currency'
  >('none');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryCurrency, setEntryCurrency] = useState<SupportedCurrencyCode>(currencyCode);

  // Income / Expense fields
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [chosenCategoryKey, setChosenCategoryKey] = useState<string>('salary');
  const [chosenAccountKey, setChosenAccountKey] = useState<string>(DEFAULT_ACCOUNT_KEY);
  const [expenseType, setExpenseType] = useState<ExpenseType>('essential');

  // Transfer fields
  const [fromAccountKey, setFromAccountKey] = useState<string>('bank');
  const [toAccountKey, setToAccountKey] = useState<string>('cash');
  const [transferNote, setTransferNote] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    kind: 'income' | 'expense' | 'transfer';
    id: string;
  } | null>(null);

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.kind === 'income'),
    [categories]
  );
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.kind === 'expense'),
    [categories]
  );

  const getCategoryMeta = (kind: 'income' | 'expense', key: string): CategoryItem => {
    const list = kind === 'income' ? incomeCategories : expenseCategories;
    return (
      list.find((c) => c.key === key) ?? {
        id: 'fallback',
        key,
        kind,
        iconName: 'tag',
        tintColor: kind === 'income' ? colors.success : colors.warning,
        tintBg:
          kind === 'income' ? 'rgba(56, 217, 169, 0.14)' : 'rgba(255, 180, 84, 0.14)',
        isSystem: false,
      }
    );
  };

  const getCategoryLabel = (cat: CategoryItem): string =>
    cat.label ? cat.label : t(`categories.${cat.key}`, { defaultValue: cat.key });

  const getAccountMeta = (key?: string): PaymentAccountItem => {
    const resolvedKey = key || DEFAULT_ACCOUNT_KEY;
    return (
      accounts.find((a) => a.key === resolvedKey) ?? {
        id: 'acc-fallback',
        key: resolvedKey,
        iconName: 'wallet',
        tintColor: colors.textSecondary,
        tintBg: 'rgba(169, 189, 217, 0.14)',
        isSystem: false,
      }
    );
  };

  const getAccountLabel = (acc: PaymentAccountItem): string =>
    acc.label ? acc.label : t(`accounts.${acc.key}`, { defaultValue: acc.key });

  const accountDropdownOptions = useMemo<SelectDropdownOption[]>(
    () =>
      accounts.map((acc) => ({
        value: acc.key,
        label: getAccountLabel(acc),
        iconName: acc.iconName,
        tintColor: acc.tintColor,
        tintBg: acc.tintBg,
      })),
    [accounts, t]
  );

  const modalCategoryOptions = useMemo<SelectDropdownOption[]>(() => {
    const list = modalMode === 'income' ? incomeCategories : expenseCategories;
    return list.map((cat) => ({
      value: cat.key,
      label: getCategoryLabel(cat),
      iconName: cat.iconName,
      tintColor: cat.tintColor,
      tintBg: cat.tintBg,
    }));
  }, [modalMode, incomeCategories, expenseCategories, t]);

  const anchorMonthKey = selectedMonthKey ?? getCurrentMonthKey();
  const periodLabel = selectedMonthKey
    ? formatMonthKeyLabel(selectedMonthKey)
    : t('analytics.allTime');

  const periodIncomes = useMemo(
    () =>
      selectedMonthKey
        ? incomes.filter((i) => getMonthKey(i.date) === selectedMonthKey)
        : incomes,
    [incomes, selectedMonthKey]
  );

  const periodExpenses = useMemo(
    () =>
      selectedMonthKey
        ? expenses.filter((e) => getMonthKey(e.date) === selectedMonthKey)
        : expenses,
    [expenses, selectedMonthKey]
  );

  const periodTransfers = useMemo(
    () =>
      selectedMonthKey
        ? transfers.filter((tr) => getMonthKey(tr.date) === selectedMonthKey)
        : transfers,
    [transfers, selectedMonthKey]
  );

  const cashflow = useMemo(
    () =>
      calculateNetCashflow(
        periodIncomes.filter((i) => i.currencyCode === currencyCode),
        periodExpenses.filter((e) => e.currencyCode === currencyCode),
        currencyCode
      ),
    [periodIncomes, periodExpenses, currencyCode]
  );

  const accountBalances = useMemo(
    () => calculateAccountBalances(accounts, incomes, expenses, currencyCode, transfers),
    [accounts, incomes, expenses, currencyCode, transfers]
  );

  const openCreateModal = (kind: 'income' | 'expense') => {
    setEditingId(null);
    setOpenDropdown('none');
    setEntryCurrency(currencyCode);
    setTitle('');
    setAmountInput('');
    setDateInput(new Date().toISOString().slice(0, 10));
    setChosenCategoryKey(kind === 'income' ? 'salary' : 'housing');
    setChosenAccountKey(selectedAccountKey ?? (kind === 'income' ? 'bank' : 'cash'));
    setExpenseType('essential');
    setError(null);
    setModalMode(kind);
  };

  const openCreateTransferModal = () => {
    setEditingId(null);
    setOpenDropdown('none');
    setEntryCurrency(currencyCode);
    const defaultFrom = selectedAccountKey ?? 'bank';
    const defaultTo = defaultFrom === 'cash' ? 'bank' : 'cash';
    setFromAccountKey(defaultFrom);
    setToAccountKey(defaultTo);
    setAmountInput('');
    setTransferNote('');
    setDateInput(new Date().toISOString().slice(0, 10));
    setError(null);
    setModalMode('transfer');
  };

  const openEditIncomeModal = (item: LocalIncomeItem) => {
    setEditingId(item.id);
    setOpenDropdown('none');
    setEntryCurrency(item.currencyCode);
    setTitle(item.name);
    setAmountInput(minorAmountToInputString(item.amountMinor, item.currencyCode));
    setDateInput(item.date);
    setChosenCategoryKey(item.incomeType);
    setChosenAccountKey(item.accountId || DEFAULT_ACCOUNT_KEY);
    setError(null);
    setModalMode('income');
  };

  const openEditExpenseModal = (item: LocalExpenseItem) => {
    setEditingId(item.id);
    setOpenDropdown('none');
    setEntryCurrency(item.currencyCode);
    setTitle(item.description);
    setAmountInput(minorAmountToInputString(item.amountMinor, item.currencyCode));
    setDateInput(item.date);
    setChosenCategoryKey(item.category);
    setChosenAccountKey(item.accountId || DEFAULT_ACCOUNT_KEY);
    setExpenseType(item.expenseType);
    setError(null);
    setModalMode('expense');
  };

  const openEditTransferModal = (item: LocalTransferItem) => {
    setEditingId(item.id);
    setOpenDropdown('none');
    setEntryCurrency(item.currencyCode);
    setFromAccountKey(item.fromAccountId);
    setToAccountKey(item.toAccountId);
    setAmountInput(minorAmountToInputString(item.amountMinor, item.currencyCode));
    setTransferNote(item.note ?? '');
    setDateInput(item.date);
    setError(null);
    setModalMode('transfer');
  };

  const closeModal = () => {
    setEditingId(null);
    setOpenDropdown('none');
    setTitle('');
    setAmountInput('');
    setTransferNote('');
    setError(null);
    setModalMode('none');
  };

  const handleSave = () => {
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())
      ? dateInput.trim()
      : new Date().toISOString().slice(0, 10);

    if (modalMode === 'transfer') {
      if (fromAccountKey === toAccountKey) {
        setError(t('activity.sameAccountError'));
        return;
      }
      const minor = parseDisplayAmountToMinor(amountInput, entryCurrency);
      if (!minor || minor <= 0n) {
        setError(t('common.invalidAmount'));
        return;
      }

      if (editingId) {
        updateTransfer(editingId, {
          fromAccountId: fromAccountKey,
          toAccountId: toAccountKey,
          amountMinor: minor,
          currencyCode: entryCurrency,
          note: transferNote.trim() || undefined,
          date: safeDate,
        });
      } else {
        addTransfer({
          id: `tr-${Date.now()}`,
          fromAccountId: fromAccountKey,
          toAccountId: toAccountKey,
          amountMinor: minor,
          currencyCode: entryCurrency,
          note: transferNote.trim() || undefined,
          date: safeDate,
        });
      }

      showToast(t('common.saved'), 'success');
      closeModal();
      return;
    }

    if (!title.trim()) {
      setError(t('common.requiredField'));
      return;
    }
    const minor = parseDisplayAmountToMinor(amountInput, entryCurrency);
    if (!minor || minor <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }

    if (modalMode === 'income') {
      const validIncomeTypes: IncomeType[] = [
        'salary',
        'business',
        'freelance',
        'rental',
        'passive',
        'pension',
        'other',
      ];
      const incomeType: IncomeType = validIncomeTypes.includes(chosenCategoryKey as IncomeType)
        ? (chosenCategoryKey as IncomeType)
        : 'other';

      if (editingId) {
        updateIncome(editingId, {
          name: title.trim(),
          incomeType,
          accountId: chosenAccountKey,
          amountMinor: minor,
          currencyCode: entryCurrency,
          date: safeDate,
        });
      } else {
        addIncome({
          id: `inc-${Date.now()}`,
          name: title.trim(),
          incomeType,
          accountId: chosenAccountKey,
          amountMinor: minor,
          currencyCode: entryCurrency,
          frequency: 'monthly',
          isActive: true,
          date: safeDate,
        });
      }
    } else if (modalMode === 'expense') {
      if (editingId) {
        updateExpense(editingId, {
          description: title.trim(),
          category: chosenCategoryKey,
          accountId: chosenAccountKey,
          expenseType,
          amountMinor: minor,
          currencyCode: entryCurrency,
          date: safeDate,
        });
      } else {
        addExpense({
          id: `exp-${Date.now()}`,
          description: title.trim(),
          category: chosenCategoryKey,
          accountId: chosenAccountKey,
          expenseType,
          amountMinor: minor,
          currencyCode: entryCurrency,
          date: safeDate,
        });
      }
    }

    showToast(t('common.saved'), 'success');
    closeModal();
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'income') {
      removeIncome(pendingDelete.id);
    } else if (pendingDelete.kind === 'expense') {
      removeExpense(pendingDelete.id);
    } else {
      removeTransfer(pendingDelete.id);
    }
    setPendingDelete(null);
    showToast(t('common.deleted'), 'info');
  };

  const filterCategories =
    filter === 'income'
      ? incomeCategories
      : filter === 'expense'
        ? expenseCategories
        : filter === 'transfer'
          ? []
          : [...expenseCategories.slice(0, 6), ...incomeCategories.slice(0, 3)];

  const q = searchQuery.trim().toLowerCase();
  const combinedRows = useMemo(() => {
    const incRows =
      filter === 'expense' || filter === 'transfer'
        ? []
        : periodIncomes
            .filter((i) => {
              const accKey = i.accountId || DEFAULT_ACCOUNT_KEY;
              const accLabel = getAccountLabel(getAccountMeta(accKey)).toLowerCase();
              return (
                (!selectedCategoryKey || i.incomeType === selectedCategoryKey) &&
                (!selectedAccountKey || accKey === selectedAccountKey) &&
                (!q ||
                  i.name.toLowerCase().includes(q) ||
                  i.incomeType.toLowerCase().includes(q) ||
                  accLabel.includes(q) ||
                  i.date.includes(q))
              );
            })
            .map((i) => {
              const cat = getCategoryMeta('income', i.incomeType);
              const acc = getAccountMeta(i.accountId);
              return {
                kind: 'income' as const,
                id: i.id,
                title: i.name,
                category: cat,
                subtitle: `${getCategoryLabel(cat)} • ${getAccountLabel(acc)} • ${i.date}`,
                amountMinor: i.amountMinor,
                currencyCode: i.currencyCode,
                sortDate: i.date,
                rawIncome: i,
              };
            });

    const expRows =
      filter === 'income' || filter === 'transfer'
        ? []
        : periodExpenses
            .filter((e) => {
              const accKey = e.accountId || DEFAULT_ACCOUNT_KEY;
              const accLabel = getAccountLabel(getAccountMeta(accKey)).toLowerCase();
              return (
                (!selectedCategoryKey || e.category === selectedCategoryKey) &&
                (!selectedAccountKey || accKey === selectedAccountKey) &&
                (!q ||
                  e.description.toLowerCase().includes(q) ||
                  e.category.toLowerCase().includes(q) ||
                  accLabel.includes(q) ||
                  e.date.includes(q))
              );
            })
            .map((e) => {
              const cat = getCategoryMeta('expense', e.category);
              const acc = getAccountMeta(e.accountId);
              return {
                kind: 'expense' as const,
                id: e.id,
                title: e.description,
                category: cat,
                subtitle: `${getCategoryLabel(cat)} • ${getAccountLabel(acc)} • ${t(`common.${e.expenseType}`)} • ${e.date}`,
                amountMinor: -e.amountMinor,
                currencyCode: e.currencyCode,
                sortDate: e.date,
                rawExpense: e,
              };
            });

    const trRows =
      filter === 'income' || filter === 'expense' || selectedCategoryKey !== null
        ? []
        : periodTransfers
            .filter((tr) => {
              const fromLabel = getAccountLabel(getAccountMeta(tr.fromAccountId)).toLowerCase();
              const toLabel = getAccountLabel(getAccountMeta(tr.toAccountId)).toLowerCase();
              return (
                (!selectedAccountKey ||
                  tr.fromAccountId === selectedAccountKey ||
                  tr.toAccountId === selectedAccountKey) &&
                (!q ||
                  (tr.note ?? '').toLowerCase().includes(q) ||
                  fromLabel.includes(q) ||
                  toLabel.includes(q) ||
                  tr.date.includes(q))
              );
            })
            .map((tr) => {
              const fromLabel = getAccountLabel(getAccountMeta(tr.fromAccountId));
              const toLabel = getAccountLabel(getAccountMeta(tr.toAccountId));
              const routeLabel = `${fromLabel} → ${toLabel}`;
              return {
                kind: 'transfer' as const,
                id: tr.id,
                title: tr.note ? tr.note : routeLabel,
                subtitle: tr.note
                  ? `${t('activity.transferLabel')} • ${routeLabel} • ${tr.date}`
                  : `${t('activity.transferLabel')} • ${tr.date}`,
                amountMinor: tr.amountMinor,
                currencyCode: tr.currencyCode,
                sortDate: tr.date,
                rawTransfer: tr,
              };
            });

    return [...incRows, ...expRows, ...trRows].sort((a, b) =>
      b.sortDate.localeCompare(a.sortDate)
    );
  }, [
    filter,
    selectedCategoryKey,
    selectedAccountKey,
    periodIncomes,
    periodExpenses,
    periodTransfers,
    q,
    categories,
    accounts,
    t,
  ]);

  const modalTitle =
    modalMode === 'income'
      ? editingId
        ? t('activity.editIncome')
        : t('activity.addIncome')
      : modalMode === 'expense'
        ? editingId
          ? t('activity.editExpense')
          : t('activity.addExpense')
        : editingId
          ? t('activity.editTransfer')
          : t('activity.transferTitle');

  return (
    <ScreenContainer
      header={
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.heading2, { color: colors.textPrimary }]}>
            {t('activity.title')}
          </Text>

          <View
            style={[
              styles.sectionTabs,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.button,
              },
            ]}
          >
            {(
              [
                { key: 'records', label: t('analytics.tabTransactions') },
                { key: 'analytics', label: t('analytics.tabCharts') },
                { key: 'plan', label: t('analytics.tabPlan') },
              ] as const
            ).map((tab) => {
              const active = activeSection === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setActiveSection(tab.key)}
                  style={[
                    styles.sectionTabBtn,
                    {
                      minHeight: 42,
                      backgroundColor: active ? colors.primary : 'transparent',
                      borderRadius: radius.input,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '600' },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      }
    >

      {activeSection === 'analytics' && (
        <AnalyticsChartsCard
          incomes={incomes}
          expenses={expenses}
          categories={categories}
          currencyCode={currencyCode}
          initialMonthKey={selectedMonthKey}
        />
      )}

      {activeSection === 'plan' && (
        <View style={{ gap: spacing.md }}>
          <Card style={styles.inlinePeriodCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              hitSlop={6}
              onPress={() => setSelectedMonthKey(shiftMonthKey(anchorMonthKey, -1))}
              style={[
                styles.periodArrowBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <ChevronLeft size={16} color={colors.textPrimary} />
            </Pressable>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '700' }]}>
              {formatMonthKeyLabel(anchorMonthKey)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              hitSlop={6}
              onPress={() => setSelectedMonthKey(shiftMonthKey(anchorMonthKey, 1))}
              style={[
                styles.periodArrowBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <ChevronRight size={16} color={colors.textPrimary} />
            </Pressable>
          </Card>
          <BudgetSection monthKey={anchorMonthKey} periodLabel={formatMonthKeyLabel(anchorMonthKey)} />
          <RecurringSection />
        </View>
      )}

      {activeSection === 'records' && (
        <>
      <Card style={styles.inlinePeriodCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          hitSlop={6}
          onPress={() => setSelectedMonthKey(shiftMonthKey(anchorMonthKey, -1))}
          style={[
            styles.periodArrowBtn,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: colors.border,
              borderRadius: radius.input,
            },
          ]}
        >
          <ChevronLeft size={16} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          hitSlop={6}
          onPress={() =>
            setSelectedMonthKey((prev) => (prev === null ? getCurrentMonthKey() : null))
          }
          style={[
            styles.periodLabelBtn,
            {
              backgroundColor: selectedMonthKey ? colors.primary : colors.secondaryBackground,
              borderColor: selectedMonthKey ? colors.primary : colors.border,
              borderRadius: radius.input,
            },
          ]}
        >
          <Text
            style={[
              typography.body,
              {
                color: selectedMonthKey ? '#FFFFFF' : colors.textPrimary,
                fontWeight: '600',
              },
            ]}
          >
            {periodLabel}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          hitSlop={6}
          onPress={() => setSelectedMonthKey(shiftMonthKey(anchorMonthKey, 1))}
          style={[
            styles.periodArrowBtn,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: colors.border,
              borderRadius: radius.input,
            },
          ]}
        >
          <ChevronRight size={16} color={colors.textPrimary} />
        </Pressable>
      </Card>

      <Card elevated style={{ gap: spacing.md }}>
        <View>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {t('activity.netCashflow')}
          </Text>
          <MoneyAmount
            amountMinor={cashflow.netCashflowMinor}
            currencyCode={currencyCode}
            size="large"
            showSign
            color={cashflow.netCashflowMinor >= 0n ? colors.success : colors.critical}
          />
        </View>
        <IncomeExpenseBar
          incomeMinor={cashflow.monthlyIncomeMinor}
          expenseMinor={cashflow.monthlyTotalExpensesMinor}
          currencyCode={currencyCode}
          incomeLabel={t('activity.incomeLabel')}
          expenseLabel={t('activity.expenseLabel')}
        />
      </Card>

      {/* ACCOUNT / WALLET BALANCES GRID (2-COLUMN WRAP — ZERO CUTOFF) */}
      <View style={{ gap: spacing.xs }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
            {t('activity.accountsOverview').toUpperCase()}
          </Text>
          {selectedAccountKey && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectedAccountKey(null)}
            >
              <Text style={[typography.caption, { color: colors.primary, fontWeight: '600' }]}>
                {t('activity.allAccounts')}
              </Text>
            </Pressable>
          )}
        </View>
        <View style={[styles.accountGrid, { gap: spacing.xs }]}>
          {accountBalances.map(({ account, balanceMinor }) => {
            const active = selectedAccountKey === account.key;
            return (
              <Pressable
                key={account.id}
                accessibilityRole="button"
                onPress={() => setSelectedAccountKey(active ? null : account.key)}
                style={[
                  styles.accountCard,
                  {
                    backgroundColor: active ? colors.surfaceElevated : colors.surface,
                    borderColor: active ? account.tintColor : colors.border,
                    borderRadius: radius.card,
                  },
                ]}
              >
                <View style={styles.accountCardHeader}>
                  <View
                    style={[
                      styles.accountIcon,
                      { backgroundColor: account.tintBg, borderRadius: radius.full },
                    ]}
                  >
                    <CategoryIcon name={account.iconName} color={account.tintColor} size={14} />
                  </View>
                  <Text
                    style={[
                      typography.caption,
                      {
                        flex: 1,
                        color: active ? colors.textPrimary : colors.textSecondary,
                        fontWeight: '600',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {getAccountLabel(account)}
                  </Text>
                </View>
                <MoneyAmount
                  amountMinor={balanceMinor}
                  currencyCode={currencyCode}
                  size="small"
                  showSign={balanceMinor !== 0n}
                  color={
                    balanceMinor > 0n
                      ? colors.success
                      : balanceMinor < 0n
                        ? colors.critical
                        : colors.textMuted
                  }
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* QUICK ACTIONS: INCOME, EXPENSE & ACCOUNT TRANSFER */}
      <View style={{ gap: spacing.xs }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <PrimaryButton
            label={t('activity.addIncome')}
            onPress={() => openCreateModal('income')}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label={t('activity.addExpense')}
            variant="secondary"
            onPress={() => openCreateModal('expense')}
            style={{ flex: 1 }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={openCreateTransferModal}
          style={[
            styles.transferBtn,
            {
              minHeight: 44,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.button,
            },
          ]}
        >
          <ArrowLeftRight size={16} color={colors.primary} />
          <Text style={[typography.body, { color: colors.primary, fontWeight: '600' }]}>
            {t('activity.transferAction')}
          </Text>
        </Pressable>
      </View>

      {/* SEARCH */}
      <View
        style={[
          styles.searchBox,
          {
            minHeight: layout.minTouchTarget,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.input,
            paddingHorizontal: spacing.md,
          },
        ]}
      >
        <Search size={18} color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('activity.searchPlaceholder')}
          placeholderTextColor={colors.textMuted}
          style={[
            typography.body,
            { flex: 1, color: colors.textPrimary, paddingVertical: 8, outlineStyle: 'none' } as never,
          ]}
        />
      </View>

      {/* TYPE FILTER PILLS (CLEAN WRAP ROW) */}
      <View style={[styles.wrapRow, { gap: spacing.xs }]}>
        {(
          [
            { key: 'all', label: t('activity.filterAll') },
            { key: 'income', label: t('activity.incomeLabel') },
            { key: 'expense', label: t('activity.expenseLabel') },
            { key: 'transfer', label: t('activity.transferLabel') },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="button"
              onPress={() => {
                setFilter(tab.key);
                setSelectedCategoryKey(null);
              }}
              style={[
                styles.filterPill,
                {
                  borderRadius: radius.full,
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '600' },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* CATEGORY FILTER DROPDOWN (ZERO HORIZONTAL CUTOFF) */}
      {filterCategories.length > 0 && (
        <SelectDropdown
          value={selectedCategoryKey ?? '__all__'}
          options={[
            {
              value: '__all__',
              label: t('activity.allCategories'),
              iconName: 'tag',
              tintColor: colors.accent,
              tintBg: 'rgba(56, 217, 169, 0.14)',
            },
            ...filterCategories.map((cat) => ({
              value: cat.key,
              label: getCategoryLabel(cat),
              iconName: cat.iconName,
              tintColor: cat.tintColor,
              tintBg: cat.tintBg,
            })),
          ]}
          onChange={(val) => setSelectedCategoryKey(val === '__all__' ? null : val)}
          isOpen={openDropdown === 'filterCategory'}
          onToggle={(next) => setOpenDropdown(next ? 'filterCategory' : 'none')}
        />
      )}

      {/* CLEAN GROUPED TRANSACTION LIST (INCOME, EXPENSE & TRANSFERS) */}
      {combinedRows.length === 0 ? (
        <Card>
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {t('activity.emptyTitle')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('activity.emptyDescription')}
          </Text>
        </Card>
      ) : (
        <Card style={styles.groupedList}>
          {combinedRows.map((row, idx) => (
            <View
              key={row.id}
              style={[
                styles.txRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
              ]}
            >
              {row.kind === 'transfer' ? (
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: 'rgba(115, 169, 255, 0.16)', borderRadius: radius.full },
                  ]}
                >
                  <ArrowLeftRight size={18} color={colors.primary} />
                </View>
              ) : (
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: row.category.tintBg, borderRadius: radius.full },
                  ]}
                >
                  <CategoryIcon
                    name={row.category.iconName}
                    color={row.category.tintColor}
                    size={18}
                  />
                </View>
              )}

              <View style={styles.txBody}>
                <View style={styles.txTopLine}>
                  <Text
                    numberOfLines={2}
                    style={[
                      typography.bodyLarge,
                      { color: colors.textPrimary, fontWeight: '600', flex: 1 },
                    ]}
                  >
                    {row.title}
                  </Text>
                  <MoneyAmount
                    amountMinor={row.amountMinor}
                    currencyCode={row.currencyCode}
                    size="small"
                    showSign={row.kind !== 'transfer'}
                    color={
                      row.kind === 'income'
                        ? colors.success
                        : row.kind === 'transfer'
                          ? colors.primary
                          : colors.textPrimary
                    }
                  />
                </View>

                <View style={styles.txBottomLine}>
                  <Text
                    numberOfLines={2}
                    style={[typography.caption, { color: colors.textMuted, flex: 1 }]}
                  >
                    {row.subtitle}
                  </Text>

                  <View style={styles.txActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('common.edit')}
                      onPress={() => {
                        if (row.kind === 'income') {
                          openEditIncomeModal(row.rawIncome);
                        } else if (row.kind === 'expense') {
                          openEditExpenseModal(row.rawExpense);
                        } else {
                          openEditTransferModal(row.rawTransfer);
                        }
                      }}
                      style={[
                        styles.txActionBtn,
                        { backgroundColor: colors.secondaryBackground, borderRadius: radius.input },
                      ]}
                    >
                      <Pencil size={14} color={colors.primary} />
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('common.delete')}
                      onPress={() => setPendingDelete({ kind: row.kind, id: row.id })}
                      style={[
                        styles.txActionBtn,
                        { backgroundColor: colors.secondaryBackground, borderRadius: radius.input },
                      ]}
                    >
                      <Trash2 size={14} color={colors.textMuted} />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </Card>
      )}
        </>
      )}

      {/* COMPACT ADD / EDIT INCOME, EXPENSE OR TRANSFER BOTTOM SHEET (WITH DROPDOWNS) */}
      <BottomSheetModal
        visible={modalMode !== 'none'}
        title={modalTitle}
        onClose={closeModal}
      >
        {modalMode === 'transfer' ? (
          <>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('activity.transferHint')}
            </Text>
            <SelectDropdown
              label={t('activity.fromAccount')}
              value={fromAccountKey}
              options={accountDropdownOptions}
              isOpen={openDropdown === 'fromAccount'}
              onToggle={(next) => setOpenDropdown(next ? 'fromAccount' : 'none')}
              onChange={(val) => {
                setFromAccountKey(val);
                setError(null);
              }}
            />
            <SelectDropdown
              label={t('activity.toAccount')}
              value={toAccountKey}
              options={accountDropdownOptions}
              isOpen={openDropdown === 'toAccount'}
              onToggle={(next) => setOpenDropdown(next ? 'toAccount' : 'none')}
              onChange={(val) => {
                setToAccountKey(val);
                setError(null);
              }}
            />
            <SelectDropdown
              label={t('currency.selectCurrency')}
              value={entryCurrency}
              options={ISO_CURRENCY_DROPDOWN_OPTIONS}
              searchable
              searchPlaceholder={t('profile.searchCurrency')}
              isOpen={openDropdown === 'currency'}
              onToggle={(next) => setOpenDropdown(next ? 'currency' : 'none')}
              onChange={(val) => setEntryCurrency(val as SupportedCurrencyCode)}
            />
            <FormInput
              label={`${t('activity.amount')} (${entryCurrency})`}
              value={amountInput}
              onChangeText={setAmountInput}
              keyboardType="decimal-pad"
              error={error}
            />
            <FormInput
              label={t('activity.transferNote')}
              value={transferNote}
              onChangeText={setTransferNote}
            />
            <DateField label={t('activity.dateLabel')} value={dateInput} onChange={setDateInput} />
          </>
        ) : (
          <>
            <SelectDropdown
              label={modalMode === 'income' ? t('activity.receivedInto') : t('activity.paidFrom')}
              value={chosenAccountKey}
              options={accountDropdownOptions}
              isOpen={openDropdown === 'account'}
              onToggle={(next) => setOpenDropdown(next ? 'account' : 'none')}
              onChange={setChosenAccountKey}
            />

            <SelectDropdown
              label={t('activity.categoryLabel')}
              value={chosenCategoryKey}
              options={modalCategoryOptions}
              isOpen={openDropdown === 'category'}
              onToggle={(next) => setOpenDropdown(next ? 'category' : 'none')}
              onChange={(key) => {
                setChosenCategoryKey(key);
                const found = expenseCategories.find((c) => c.key === key);
                if (found?.defaultExpenseType) {
                  setExpenseType(found.defaultExpenseType);
                }
              }}
            />

            <FormInput
              label={modalMode === 'income' ? t('activity.sourceName') : t('activity.description')}
              value={title}
              onChangeText={setTitle}
            />
            <SelectDropdown
              label={t('currency.selectCurrency')}
              value={entryCurrency}
              options={ISO_CURRENCY_DROPDOWN_OPTIONS}
              searchable
              searchPlaceholder={t('profile.searchCurrency')}
              isOpen={openDropdown === 'currency'}
              onToggle={(next) => setOpenDropdown(next ? 'currency' : 'none')}
              onChange={(val) => setEntryCurrency(val as SupportedCurrencyCode)}
            />
            <FormInput
              label={`${t('activity.amount')} (${entryCurrency})`}
              value={amountInput}
              onChangeText={setAmountInput}
              keyboardType="decimal-pad"
              error={error}
            />
            <DateField label={t('activity.dateLabel')} value={dateInput} onChange={setDateInput} />

            {modalMode === 'expense' && (
              <View style={[styles.row, { gap: spacing.sm }]}>
                {(['essential', 'discretionary'] as const).map((type) => {
                  const active = expenseType === type;
                  return (
                    <Pressable
                      key={type}
                      accessibilityRole="button"
                      onPress={() => setExpenseType(type)}
                      style={[
                        styles.pill,
                        {
                          minHeight: layout.minTouchTarget,
                          borderRadius: radius.button,
                          backgroundColor: active ? colors.primary : colors.surface,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.body,
                          { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                        ]}
                      >
                        {t(`common.${type}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        )}

        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={closeModal}
            style={{ flex: 1 }}
          />
          <PrimaryButton label={t('common.save')} onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={t('common.confirmDeleteTitle')}
        message={t('common.confirmDeleteMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  accountGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  accountCard: {
    flexBasis: '47%',
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    gap: 6,
  },
  accountCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transferBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
  catFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  groupedList: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  txBody: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  txTopLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  txBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  txActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  txActionBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIcon: {
    width: 38,
    height: 38,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlinePeriodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  periodArrowBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  periodLabelBtn: {
    paddingHorizontal: 16,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  sectionTabs: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderWidth: 1,
  },
  sectionTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});
