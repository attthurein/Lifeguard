import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, FileSpreadsheet, FileText } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { SupportedCurrencyCode } from '@lifeguard/contracts';
import { Card } from '../../components/Card';
import { CategoryIcon } from '../../components/CategoryIcon';
import { DateField } from '../../components/DateField';
import { IncomeExpenseBar } from '../../components/IncomeExpenseBar';
import { MoneyAmount } from '../../components/MoneyAmount';
import {
  exportCsvReportFile,
  exportPrintablePdfReportFile,
  generateMonthlyCsvReport,
  generateMonthlyHtmlReport,
} from '../../services/reportExport';
import { useAppStore } from '../../store/useAppStore';
import {
  useFinancialStore,
  type LocalExpenseItem,
  type LocalIncomeItem,
} from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import {
  computeCategoryBreakdownByRange,
  computeMonthlyTrend,
  computePeriodTotalsByRange,
  formatMonthKeyLabel,
  getCurrentMonthKey,
  getMonthDateBounds,
  shiftMonthKey,
} from '../../utils/analytics';
import type { CategoryItem } from '../../utils/categories';

type AnalyticsFilterMode = 'month' | 'range';

interface AnalyticsChartsCardProps {
  incomes: readonly LocalIncomeItem[];
  expenses: readonly LocalExpenseItem[];
  categories: CategoryItem[];
  currencyCode: SupportedCurrencyCode;
  initialMonthKey?: string | null;
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export function AnalyticsChartsCard({
  incomes,
  expenses,
  categories,
  currencyCode,
  initialMonthKey,
}: AnalyticsChartsCardProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const displayName = useFinancialStore((s) => s.displayName);
  const householdName = useFinancialStore((s) => s.householdName);
  const transfers = useFinancialStore((s) => s.transfers);
  const assets = useFinancialStore((s) => s.assets);
  const liabilities = useFinancialStore((s) => s.liabilities);
  const savingsGoals = useFinancialStore((s) => s.savingsGoals);

  const todayIso = new Date().toISOString().slice(0, 10);
  const defaultMonth = initialMonthKey ?? getCurrentMonthKey();
  const defaultBounds = getMonthDateBounds(defaultMonth);

  const [mode, setMode] = useState<AnalyticsFilterMode>('month');
  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);
  const [allTimeActive, setAllTimeActive] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<string>(defaultBounds.startDate);
  const [endDate, setEndDate] = useState<string>(defaultBounds.endDate);

  const effectiveRange = useMemo<{ start: string | null; end: string | null; label: string }>(() => {
    if (allTimeActive) {
      return { start: null, end: null, label: t('analytics.allTime') };
    }
    if (mode === 'month') {
      const bounds = getMonthDateBounds(selectedMonth);
      return {
        start: bounds.startDate,
        end: bounds.endDate,
        label: formatMonthKeyLabel(selectedMonth),
      };
    }
    return {
      start: startDate || null,
      end: endDate || null,
      label: `${startDate || '...'} → ${endDate || '...'}`,
    };
  }, [allTimeActive, mode, selectedMonth, startDate, endDate, t]);

  const isRangeInvalid =
    !allTimeActive && mode === 'range' && Boolean(startDate && endDate && startDate > endDate);

  const periodTotals = useMemo(
    () =>
      isRangeInvalid
        ? { incomeMinor: 0n, expenseMinor: 0n, netMinor: 0n }
        : computePeriodTotalsByRange(
            incomes,
            expenses,
            currencyCode,
            effectiveRange.start,
            effectiveRange.end
          ),
    [incomes, expenses, currencyCode, effectiveRange, isRangeInvalid]
  );

  const breakdown = useMemo(
    () =>
      isRangeInvalid
        ? []
        : computeCategoryBreakdownByRange(
            expenses,
            currencyCode,
            effectiveRange.start,
            effectiveRange.end
          ),
    [expenses, currencyCode, effectiveRange, isRangeInvalid]
  );

  const trendAnchorMonth =
    mode === 'month' && !allTimeActive
      ? selectedMonth
      : endDate && /^\d{4}-\d{2}/.test(endDate)
        ? endDate.slice(0, 7)
        : getCurrentMonthKey();

  const trend = useMemo(
    () => computeMonthlyTrend(incomes, expenses, currencyCode, trendAnchorMonth, 6),
    [incomes, expenses, currencyCode, trendAnchorMonth]
  );

  const maxTrendVal = trend.reduce((max, item) => {
    const m = item.incomeMinor > item.expenseMinor ? item.incomeMinor : item.expenseMinor;
    return m > max ? m : max;
  }, 0n);

  const barHeight = (val: bigint): number => {
    if (maxTrendVal <= 0n || val <= 0n) return 4;
    const pct = Number((val * 100n) / maxTrendVal);
    return Math.max(6, Math.round((pct / 100) * 64));
  };

  const getCategoryMeta = (key: string) =>
    categories.find((c) => c.kind === 'expense' && c.key === key) ?? {
      id: 'fallback',
      key,
      kind: 'expense' as const,
      iconName: 'tag',
      tintColor: colors.warning,
      tintBg: 'rgba(255, 180, 84, 0.16)',
      isSystem: false,
    };

  const applyPreset = (preset: 'thisMonth' | 'last30' | 'last3Months' | 'allTime') => {
    if (preset === 'allTime') {
      setAllTimeActive(true);
      return;
    }
    setAllTimeActive(false);
    if (preset === 'thisMonth') {
      const cur = getCurrentMonthKey();
      setMode('month');
      setSelectedMonth(cur);
      return;
    }
    setMode('range');
    if (preset === 'last30') {
      setStartDate(isoDaysAgo(30));
      setEndDate(todayIso);
    } else {
      setStartDate(isoDaysAgo(90));
      setEndDate(todayIso);
    }
  };

  const handleQuickExport = async (format: 'csv' | 'pdf') => {
    if (isRangeInvalid) return;
    const periodSlug = allTimeActive
      ? 'all-time'
      : mode === 'month'
        ? selectedMonth
        : `${startDate}_to_${endDate}`;
    const input = {
      displayName,
      householdName,
      periodLabel: effectiveRange.label,
      monthKey: !allTimeActive && mode === 'month' ? selectedMonth : null,
      startDate: effectiveRange.start,
      endDate: effectiveRange.end,
      currencyCode,
      incomes,
      expenses,
      transfers,
      assets,
      liabilities,
      savingsGoals,
    };

    if (format === 'csv') {
      const csv = generateMonthlyCsvReport(input);
      await exportCsvReportFile(csv, `lifeguard-report-${periodSlug}.csv`);
    } else {
      const html = generateMonthlyHtmlReport(input);
      await exportPrintablePdfReportFile(html, `lifeguard-statement-${periodSlug}.html`);
    }
    showToast(t('reports.exportSuccess'), 'success');
  };

  return (
    <View style={{ gap: spacing.md }}>
      {/* PERIOD & DATE RANGE FILTER CARD */}
      <Card style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.xs }]}>
          {(
            [
              { key: 'month', label: t('analytics.filterModeMonth') },
              { key: 'range', label: t('analytics.filterModeRange') },
            ] as const
          ).map((item) => {
            const active = !allTimeActive && mode === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                onPress={() => {
                  setAllTimeActive(false);
                  setMode(item.key);
                }}
                style={[
                  styles.modePill,
                  {
                    borderRadius: radius.button,
                    backgroundColor: active ? colors.primary : colors.secondaryBackground,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* QUICK PRESETS (BALANCED 2x2 GRID) */}
        <View style={[styles.presetGrid, { gap: spacing.xs }]}>
          {(
            [
              { key: 'thisMonth', label: t('analytics.presetThisMonth') },
              { key: 'last30', label: t('analytics.presetLast30Days') },
              { key: 'last3Months', label: t('analytics.presetLast3Months') },
              { key: 'allTime', label: t('analytics.allTime') },
            ] as const
          ).map((p) => {
            const isAllActive = p.key === 'allTime' && allTimeActive;
            return (
              <Pressable
                key={p.key}
                accessibilityRole="button"
                onPress={() => applyPreset(p.key)}
                style={[
                  styles.presetChip,
                  {
                    borderRadius: radius.input,
                    backgroundColor: isAllActive ? colors.primary : colors.secondaryBackground,
                    borderColor: isAllActive ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: isAllActive ? '#FFFFFF' : colors.textSecondary, fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                >
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* BY MONTH STEPPER */}
        {!allTimeActive && mode === 'month' && (
          <View style={styles.monthStepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              hitSlop={6}
              onPress={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
              style={[
                styles.stepBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <ChevronLeft size={18} color={colors.textPrimary} />
            </Pressable>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '700' }]}>
              {formatMonthKeyLabel(selectedMonth)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              hitSlop={6}
              onPress={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
              style={[
                styles.stepBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <ChevronRight size={18} color={colors.textPrimary} />
            </Pressable>
          </View>
        )}

        {/* CUSTOM DATE RANGE PICKER */}
        {!allTimeActive && mode === 'range' && (
          <View style={{ gap: spacing.xs }}>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <View style={{ flex: 1 }}>
                <DateField
                  label={t('analytics.startDate')}
                  value={startDate}
                  onChange={setStartDate}
                  pickerOnly
                />
              </View>
              <View style={{ flex: 1 }}>
                <DateField
                  label={t('analytics.endDate')}
                  value={endDate}
                  onChange={setEndDate}
                  pickerOnly
                />
              </View>
            </View>
            {isRangeInvalid && (
              <Text style={[typography.caption, { color: colors.critical }]}>
                {t('analytics.invalidDateRange')}
              </Text>
            )}
          </View>
        )}
      </Card>

      {/* PERIOD SUMMARY CARD */}
      <Card elevated style={{ gap: spacing.md }}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('analytics.periodSummary')} • {effectiveRange.label}
            </Text>
            <MoneyAmount
              amountMinor={periodTotals.netMinor}
              currencyCode={currencyCode}
              size="medium"
              showSign
              color={periodTotals.netMinor >= 0n ? colors.success : colors.critical}
            />
          </View>
          <View style={styles.exportBtns}>
            <Pressable
              accessibilityRole="button"
              disabled={isRangeInvalid}
              onPress={() => void handleQuickExport('csv')}
              style={[
                styles.exportChip,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                  opacity: isRangeInvalid ? 0.5 : 1,
                },
              ]}
            >
              <FileSpreadsheet size={14} color={colors.accent} />
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
                {t('reports.quickExportCsv')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isRangeInvalid}
              onPress={() => void handleQuickExport('pdf')}
              style={[
                styles.exportChip,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                  opacity: isRangeInvalid ? 0.5 : 1,
                },
              ]}
            >
              <FileText size={14} color={colors.primary} />
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
                {t('reports.quickExportPdf')}
              </Text>
            </Pressable>
          </View>
        </View>
        <IncomeExpenseBar
          incomeMinor={periodTotals.incomeMinor}
          expenseMinor={periodTotals.expenseMinor}
          currencyCode={currencyCode}
          incomeLabel={t('activity.incomeLabel')}
          expenseLabel={t('activity.expenseLabel')}
        />
      </Card>

      {/* 6-MONTH TREND CHART */}
      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {t('analytics.monthlyTrendTitle')}
          </Text>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('activity.incomeLabel')}
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: colors.warning }]} />
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('activity.expenseLabel')}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.chartRow}>
          {trend.map((pt) => (
            <View key={pt.monthKey} style={styles.monthCol}>
              <View style={styles.barPair}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight(pt.incomeMinor),
                      backgroundColor: pt.incomeMinor > 0n ? colors.success : colors.border,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight(pt.expenseMinor),
                      backgroundColor: pt.expenseMinor > 0n ? colors.warning : colors.border,
                    },
                  ]}
                />
              </View>
              <Text style={[typography.caption, { color: colors.textMuted, fontSize: 10 }]}>
                {pt.shortLabel}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {/* CATEGORY BREAKDOWN */}
      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {t('analytics.categoryBreakdownTitle')}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {effectiveRange.label}
          </Text>
        </View>

        {breakdown.length === 0 ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('analytics.noSpendingData')}
          </Text>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {breakdown.slice(0, 8).map((entry) => {
              const meta = getCategoryMeta(entry.categoryKey);
              const label = meta.label
                ? meta.label
                : t(`categories.${meta.key}`, { defaultValue: meta.key });
              return (
                <View key={entry.categoryKey} style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <View style={styles.catLeft}>
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: meta.tintBg, borderRadius: radius.full },
                        ]}
                      >
                        <CategoryIcon name={meta.iconName} color={meta.tintColor} size={14} />
                      </View>
                      <Text
                        style={[typography.body, { color: colors.textPrimary, fontWeight: '500' }]}
                        numberOfLines={1}
                      >
                        {label}
                      </Text>
                    </View>
                    <View style={styles.catRight}>
                      <MoneyAmount
                        amountMinor={entry.amountMinor}
                        currencyCode={currencyCode}
                        size="small"
                      />
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textMuted, minWidth: 38, textAlign: 'right' },
                        ]}
                      >
                        {entry.sharePct}%
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.track,
                      { backgroundColor: colors.secondaryBackground, borderRadius: radius.full },
                    ]}
                  >
                    <View
                      style={{
                        width: `${Math.max(4, Math.min(100, entry.sharePct))}%`,
                        height: '100%',
                        backgroundColor: meta.tintColor,
                        borderRadius: radius.full,
                      }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modePill: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  presetChip: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
  },
  monthStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 88,
    paddingTop: 8,
    gap: 6,
  },
  monthCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 68,
  },
  bar: {
    width: 10,
    borderRadius: 4,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBox: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    height: 7,
    overflow: 'hidden',
  },
  exportBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exportChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
  },
});
