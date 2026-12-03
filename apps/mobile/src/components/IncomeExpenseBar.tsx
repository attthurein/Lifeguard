import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { MoneyAmount } from './MoneyAmount';

interface IncomeExpenseBarProps {
  incomeMinor: bigint;
  expenseMinor: bigint;
  currencyCode: string;
  incomeLabel: string;
  expenseLabel: string;
}

/**
 * Data-driven Income vs Expense comparison chart using exact BigInt proportions.
 */
export function IncomeExpenseBar({
  incomeMinor,
  expenseMinor,
  currencyCode,
  incomeLabel,
  expenseLabel,
}: IncomeExpenseBarProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const maxVal = incomeMinor > expenseMinor ? incomeMinor : expenseMinor;

  const incomePct =
    maxVal > 0n ? Math.max(4, Number((incomeMinor * 100n) / maxVal)) : 0;
  const expensePct =
    maxVal > 0n ? Math.max(4, Number((expenseMinor * 100n) / maxVal)) : 0;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ gap: 4 }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>{incomeLabel}</Text>
          <MoneyAmount
            amountMinor={incomeMinor}
            currencyCode={currencyCode}
            size="small"
            color={colors.success}
          />
        </View>
        <View style={[styles.track, { backgroundColor: colors.secondaryBackground, borderRadius: radius.full }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${incomePct}%`,
                backgroundColor: colors.success,
                borderRadius: radius.full,
              },
            ]}
          />
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>{expenseLabel}</Text>
          <MoneyAmount
            amountMinor={expenseMinor}
            currencyCode={currencyCode}
            size="small"
            color={colors.warning}
          />
        </View>
        <View style={[styles.track, { backgroundColor: colors.secondaryBackground, borderRadius: radius.full }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${expensePct}%`,
                backgroundColor: colors.warning,
                borderRadius: radius.full,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  track: {
    height: 8,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
