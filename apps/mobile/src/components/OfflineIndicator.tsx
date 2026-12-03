import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeProvider';

export function OfflineIndicator() {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  return (
    <View
      accessible
      accessibilityRole="text"
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.input,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          gap: spacing.sm,
        },
      ]}
    >
      <ShieldCheck size={16} color={colors.accent} />
      <Text style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}>
        {t('app.offlineNotice')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
});
