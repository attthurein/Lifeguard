import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '../../src/components/Card';
import { IncomeExpenseBar } from '../../src/components/IncomeExpenseBar';
import { MoneyAmount } from '../../src/components/MoneyAmount';
import { OfflineIndicator } from '../../src/components/OfflineIndicator';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ProgressBar } from '../../src/components/ProgressBar';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { computeFinancialSnapshot } from '../../src/services/financialSnapshot';
import { useAppStore } from '../../src/store/useAppStore';
import { useFinancialStore } from '../../src/store/useFinancialStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function HomeScreen() {
  const router = useRouter();
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const hideAmounts = useAppStore((s) => s.hideFinancialAmounts);
  const toggleHideAmounts = useAppStore((s) => s.toggleHideFinancialAmounts);
  const showToast = useAppStore((s) => s.showToast);

  const displayName = useFinancialStore((s) => s.displayName);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const emergencyTargetMonths = useFinancialStore((s) => s.emergencyTargetMonths);
  const incomes = useFinancialStore((s) => s.incomes);
  const expenses = useFinancialStore((s) => s.expenses);
  const assets = useFinancialStore((s) => s.assets);
  const liabilities = useFinancialStore((s) => s.liabilities);
  const loadSampleTestData = useFinancialStore((s) => s.loadSampleTestData);

  const snapshot = useMemo(
    () =>
      computeFinancialSnapshot({
        currencyCode,
        incomes: incomes.filter((i) => i.currencyCode === currencyCode),
        expenses: expenses.filter((e) => e.currencyCode === currencyCode),
        assets: assets.filter((a) => a.currencyCode === currencyCode),
        liabilities: liabilities.filter((l) => l.currencyCode === currencyCode),
        emergencyTargetMonths,
      }),
    [currencyCode, incomes, expenses, assets, liabilities, emergencyTargetMonths]
  );

  const progress = snapshot.emergencyFund.progressPct ?? 0;
  const statusTone =
    snapshot.emergencyFund.coverageMonths === null
      ? 'accent'
      : progress >= 100
        ? 'success'
        : progress >= 40
          ? 'warning'
          : 'critical';

  const statusColor =
    statusTone === 'success'
      ? colors.success
      : statusTone === 'warning'
        ? colors.warning
        : statusTone === 'critical'
          ? colors.critical
          : colors.accent;

  const statusLabel =
    snapshot.emergencyFund.coverageMonths === null
      ? t('home.statusSetup')
      : progress >= 100
        ? t('home.statusStrong')
        : progress >= 40
          ? t('home.statusBuilding')
          : t('home.statusNeedsAttention');

  const recentItems = [
    ...incomes.slice(0, 2).map((i) => ({
      id: i.id,
      title: i.name,
      date: i.date,
      amountMinor: i.amountMinor,
      currencyCode: i.currencyCode,
      isIncome: true,
    })),
    ...expenses.slice(0, 3).map((e) => ({
      id: e.id,
      title: e.description,
      date: e.date,
      amountMinor: -e.amountMinor,
      currencyCode: e.currencyCode,
      isIncome: false,
    })),
  ].slice(0, 4);

  return (
    <ScreenContainer
      header={
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
              {displayName ? `${t('home.greeting')}, ${displayName}` : t('app.tagline')}
            </Text>
            <Text style={[typography.heading2, { color: colors.textPrimary }]}>
              {t('home.title')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hideAmounts ? t('home.showAmounts') : t('home.hideAmounts')}
            onPress={toggleHideAmounts}
            style={[
              styles.iconBtn,
              {
                minWidth: layout.minTouchTarget,
                minHeight: layout.minTouchTarget,
                borderRadius: radius.button,
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {hideAmounts ? (
              <EyeOff size={20} color={colors.textPrimary} />
            ) : (
              <Eye size={20} color={colors.textPrimary} />
            )}
          </Pressable>
        </View>
      }
    >

      {/* HERO NET WORTH CARD */}
      <Card elevated style={{ gap: spacing.md }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
            {t('home.totalNetWorth')}
          </Text>
          <View
            style={[
              styles.pillBadge,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.full,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {currencyCode}
            </Text>
          </View>
        </View>

        <MoneyAmount
          amountMinor={snapshot.netWorth.netWorthMinor}
          currencyCode={currencyCode}
          size="large"
          color={snapshot.netWorth.netWorthMinor >= 0n ? colors.textPrimary : colors.critical}
        />

        <View style={[styles.splitRow, { gap: spacing.sm }]}>
          <View
            style={[
              styles.subPill,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.input,
                padding: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('assets.totalAssets')}
            </Text>
            <MoneyAmount
              amountMinor={snapshot.assets.totalAssetsMinor}
              currencyCode={currencyCode}
              size="small"
              color={colors.success}
            />
          </View>
          <View
            style={[
              styles.subPill,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.input,
                padding: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('assets.totalLiabilities')}
            </Text>
            <MoneyAmount
              amountMinor={snapshot.debtBurden.totalOutstandingMinor}
              currencyCode={currencyCode}
              size="small"
              color={colors.warning}
            />
          </View>
        </View>
      </Card>

      {/* MONTHLY CASH FLOW + INCOME VS EXPENSE CHART */}
      <Card style={{ gap: spacing.md }}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('home.monthlyCashFlow')}
            </Text>
            <MoneyAmount
              amountMinor={snapshot.cashflow.netCashflowMinor}
              currencyCode={currencyCode}
              size="medium"
              showSign
              color={snapshot.cashflow.netCashflowMinor >= 0n ? colors.success : colors.critical}
            />
          </View>
          <TrendingUp
            size={20}
            color={snapshot.cashflow.netCashflowMinor >= 0n ? colors.success : colors.critical}
          />
        </View>
        <IncomeExpenseBar
          incomeMinor={snapshot.cashflow.monthlyIncomeMinor}
          expenseMinor={snapshot.cashflow.monthlyTotalExpensesMinor}
          currencyCode={currencyCode}
          incomeLabel={t('activity.incomeLabel')}
          expenseLabel={t('activity.expenseLabel')}
        />
      </Card>

      {/* EMERGENCY FUND & FINANCIAL PROTECTION */}
      <Card style={{ gap: spacing.md }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {t('home.protectionCardTitle')}
          </Text>
          <ShieldCheck size={20} color={colors.accent} />
        </View>

        <View style={styles.rowBetween}>
          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('home.coverageLabel')}
            </Text>
            <Text style={[typography.heading1, { color: colors.textPrimary }]}>
              {snapshot.emergencyFund.coverageMonths !== null
                ? `${snapshot.emergencyFund.coverageMonths} ${t('common.months')}`
                : '—'}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('home.targetLabel')}
            </Text>
            <Text style={[typography.heading3, { color: colors.textSecondary }]}>
              {emergencyTargetMonths} {t('common.months')}
            </Text>
          </View>
        </View>

        <ProgressBar percent={progress} tone={statusTone} />

        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: statusColor, fontWeight: '600', flex: 1 }]}>
            {statusLabel}
          </Text>
          {snapshot.emergencyFund.coverageMonths !== null && (
            <View
              style={[
                styles.pillBadge,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: statusColor,
                  borderRadius: radius.full,
                },
              ]}
            >
              <Text style={[typography.caption, { color: statusColor, fontWeight: '700' }]}>
                {progress}%
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.rowBetween, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm }]}>
          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('home.emergencySavings')}
            </Text>
            <MoneyAmount
              amountMinor={snapshot.emergencyFund.availableSavingsMinor}
              currencyCode={currencyCode}
              size="small"
            />
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('home.fundingGap')}
            </Text>
            <MoneyAmount
              amountMinor={snapshot.emergencyFund.fundingGapMinor}
              currencyCode={currencyCode}
              size="small"
              color={colors.warning}
            />
          </View>
        </View>
      </Card>

      {/* QUICK ACTIONS */}
      <View style={[styles.quickGrid, { gap: spacing.sm }]}>
        {[
          {
            label: t('home.addIncome'),
            icon: <ArrowDownLeft size={18} color={colors.success} />,
            onPress: () => router.push('/(tabs)/activity'),
          },
          {
            label: t('home.addExpense'),
            icon: <ArrowUpRight size={18} color={colors.warning} />,
            onPress: () => router.push('/(tabs)/activity'),
          },
          {
            label: t('tabs.protection'),
            icon: <ShieldCheck size={18} color={colors.primary} />,
            onPress: () => router.push('/(tabs)/protection'),
          },
          {
            label: t('tabs.assets'),
            icon: <Wallet size={18} color={colors.accent} />,
            onPress: () => router.push('/(tabs)/assets'),
          },
        ].map((action) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            onPress={action.onPress}
            style={({ pressed }) => [
              styles.quickTile,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.card,
                padding: spacing.md,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.txIcon,
                { backgroundColor: colors.secondaryBackground, borderRadius: radius.input },
              ]}
            >
              {action.icon}
            </View>
            <Text
              numberOfLines={1}
              style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* RECENT TRANSACTIONS */}
      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {t('home.recentActivity')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/activity')}
          >
            <Text style={[typography.body, { color: colors.primary, fontWeight: '600' }]}>
              {t('home.viewAll')}
            </Text>
          </Pressable>
        </View>

        {recentItems.length === 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {t('home.emptySummary')}
            </Text>
            <PrimaryButton
              label={t('profile.loadSampleData')}
              variant="secondary"
              onPress={() => {
                loadSampleTestData();
                showToast(t('profile.sampleDataLoaded'), 'success');
              }}
            />
          </View>
        ) : (
          recentItems.map((item) => (
            <View
              key={item.id}
              style={[
                styles.rowBetween,
                { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
              ]}
            >
              <View
                style={[
                  styles.txIcon,
                  {
                    backgroundColor: colors.secondaryBackground,
                    borderRadius: radius.input,
                  },
                ]}
              >
                {item.isIncome ? (
                  <TrendingUp size={16} color={colors.success} />
                ) : (
                  <Receipt size={16} color={colors.warning} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '500' }]}>
                  {item.title}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>{item.date}</Text>
              </View>
              <MoneyAmount
                amountMinor={item.amountMinor}
                currencyCode={item.currencyCode}
                size="small"
                showSign
                color={item.isIncome ? colors.success : colors.textPrimary}
              />
            </View>
          ))
        )}
      </Card>

      <OfflineIndicator />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  splitRow: {
    flexDirection: 'row',
  },
  subPill: {
    flex: 1,
    borderWidth: 1,
    gap: 4,
  },
  pillBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  quickTile: {
    flex: 1,
    minWidth: '22%',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  txIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
