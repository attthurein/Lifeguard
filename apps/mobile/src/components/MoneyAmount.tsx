import React from 'react';
import { Text, type TextStyle } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from '../theme/ThemeProvider';
import { formatMinorAmount } from '../utils/formatMoney';

interface MoneyAmountProps {
  amountMinor: bigint;
  currencyCode: string;
  size?: 'large' | 'medium' | 'small';
  showSign?: boolean;
  color?: string;
  style?: TextStyle;
}

export function MoneyAmount({
  amountMinor,
  currencyCode,
  size = 'medium',
  showSign = false,
  color,
  style,
}: MoneyAmountProps) {
  const { colors, typography } = useTheme();
  const hidden = useAppStore((s) => s.hideFinancialAmounts);

  const baseStyle =
    size === 'large'
      ? typography.financialAmount
      : size === 'medium'
        ? typography.heading3
        : typography.body;

  return (
    <Text
      style={[
        {
          fontSize: baseStyle.fontSize,
          fontWeight: baseStyle.fontWeight,
          lineHeight: baseStyle.lineHeight,
          color: color ?? colors.textPrimary,
          fontVariant: ['tabular-nums'],
        },
        style,
      ]}
    >
      {formatMinorAmount(amountMinor, currencyCode, { hidden, showSign })}
    </Text>
  );
}
