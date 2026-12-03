import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calculator } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { parseDisplayAmountToMinor } from '../../utils/formatMoney';
import { simulateDebtPayoff, type DebtPayoffStrategy } from '../../utils/planning';

export function DebtPayoffPlannerCard() {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const liabilities = useFinancialStore((s) => s.liabilities);

  const [strategy, setStrategy] = useState<DebtPayoffStrategy>('avalanche');
  const [extraInput, setExtraInput] = useState('0');

  const currencyDebts = useMemo(
    () => liabilities.filter((l) => l.currencyCode === currencyCode && l.outstandingMinor > 0n),
    [liabilities, currencyCode]
  );

  const extraMinor = parseDisplayAmountToMinor(extraInput || '0', currencyCode) ?? 0n;

  const avalanchePlan = useMemo(
    () =>
      simulateDebtPayoff({
        liabilities: currencyDebts,
        currencyCode,
        strategy: 'avalanche',
        extraMonthlyMinor: extraMinor,
      }),
    [currencyDebts, currencyCode, extraMinor]
  );

  const snowballPlan = useMemo(
    () =>
      simulateDebtPayoff({
        liabilities: currencyDebts,
        currencyCode,
        strategy: 'snowball',
        extraMonthlyMinor: extraMinor,
      }),
    [currencyDebts, currencyCode, extraMinor]
  );

  if (currencyDebts.length === 0) {
    return null;
  }

  const activePlan = strategy === 'avalanche' ? avalanchePlan : snowballPlan;
  const interestSavedByAvalanche =
    snowballPlan.totalInterestPaidMinor > avalanchePlan.totalInterestPaidMinor
      ? snowballPlan.totalInterestPaidMinor - avalanchePlan.totalInterestPaidMinor
      : 0n;

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={styles.rowBetween}>
        <View style={styles.titleRow}>
          <Calculator size={18} color={colors.accent} />
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {t('debtPlanner.title')}
          </Text>
        </View>
      </View>

      <View style={[styles.row, { gap: spacing.xs }]}>
        {(
          [
            { key: 'avalanche', label: t('debtPlanner.avalanche') },
            { key: 'snowball', label: t('debtPlanner.snowball') },
          ] as const
        ).map((item) => {
          const active = strategy === item.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              onPress={() => setStrategy(item.key)}
              style={[
                styles.pill,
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
                  {
                    color: active ? '#FFFFFF' : colors.textPrimary,
                    fontWeight: '700',
                    textAlign: 'center',
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[typography.caption, { color: colors.textMuted }]}>
        {strategy === 'avalanche'
          ? t('debtPlanner.avalancheDesc')
          : t('debtPlanner.snowballDesc')}
      </Text>

      <FormInput
        label={`${t('debtPlanner.extraMonthly')} (${currencyCode})`}
        value={extraInput}
        onChangeText={setExtraInput}
        keyboardType="decimal-pad"
        placeholder="0"
      />

      <View style={[styles.metricRow, { gap: spacing.sm }]}>
        <View
          style={[
            styles.metricBox,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: colors.border,
              borderRadius: radius.input,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {t('debtPlanner.debtFreeIn')}
          </Text>
          <Text style={[typography.heading3, { color: colors.accent }]}>
            {activePlan.capped
              ? `${activePlan.monthsToDebtFree}+ ${t('common.months')}`
              : `${activePlan.monthsToDebtFree} ${t('common.months')}`}
          </Text>
        </View>
        <View
          style={[
            styles.metricBox,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: colors.border,
              borderRadius: radius.input,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {t('debtPlanner.totalInterest')}
          </Text>
          <MoneyAmount
            amountMinor={activePlan.totalInterestPaidMinor}
            currencyCode={currencyCode}
            size="small"
            color={colors.warning}
          />
        </View>
      </View>

      {interestSavedByAvalanche > 0n && (
        <View
          style={[
            styles.tipBox,
            {
              backgroundColor: 'rgba(56, 217, 169, 0.12)',
              borderColor: colors.accent,
              borderRadius: radius.input,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
            {t('debtPlanner.avalancheSaves')}:{' '}
            <MoneyAmount
              amountMinor={interestSavedByAvalanche}
              currencyCode={currencyCode}
              size="small"
              color={colors.accent}
            />
          </Text>
        </View>
      )}

      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('debtPlanner.payoffOrder').toUpperCase()}
        </Text>
        {activePlan.payoffOrder.map((step, idx) => (
          <View
            key={step.id}
            style={[
              styles.orderRow,
              idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
            ]}
          >
            <View style={[styles.stepBadge, { backgroundColor: colors.secondaryBackground }]}>
              <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                {idx + 1}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '500' }]}>
                {step.name}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {step.interestRatePct}% APR
              </Text>
            </View>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
              {t('debtPlanner.monthLabel', { month: step.payoffMonth })}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderWidth: 1,
  },
  metricRow: {
    flexDirection: 'row',
  },
  metricBox: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    gap: 4,
  },
  tipBox: {
    padding: 10,
    borderWidth: 1,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
