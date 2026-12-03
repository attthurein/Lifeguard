import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

interface ProgressBarProps {
  /** 0 to 100 */
  percent: number;
  tone?: 'accent' | 'success' | 'warning' | 'critical';
}

export function ProgressBar({ percent, tone = 'accent' }: ProgressBarProps) {
  const { colors, radius } = useTheme();
  const clamped = Math.min(100, Math.max(0, percent));

  const fillColor =
    tone === 'success'
      ? colors.success
      : tone === 'warning'
        ? colors.warning
        : tone === 'critical'
          ? colors.critical
          : colors.accent;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={[
        styles.track,
        {
          backgroundColor: colors.border,
          borderRadius: radius.full,
        },
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped}%`,
            backgroundColor: fillColor,
            borderRadius: radius.full,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
