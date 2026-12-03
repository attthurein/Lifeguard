import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react-native';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from '../theme/ThemeProvider';

export function ToastBanner() {
  const { colors, radius, spacing, typography } = useTheme();
  const toast = useAppStore((s) => s.toast);
  const clearToast = useAppStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      clearToast();
    }, 2800);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  const accentColor =
    toast.tone === 'success'
      ? colors.success
      : toast.tone === 'error'
        ? colors.critical
        : colors.primary;

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <Pressable
        onPress={clearToast}
        style={[
          styles.banner,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: accentColor,
            borderRadius: radius.button,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        {toast.tone === 'success' ? (
          <CheckCircle2 size={18} color={accentColor} />
        ) : toast.tone === 'error' ? (
          <AlertCircle size={18} color={accentColor} />
        ) : (
          <Info size={18} color={accentColor} />
        )}
        <Text style={[typography.body, { color: colors.textPrimary, flex: 1 }]}>
          {toast.message}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 1000,
  },
  banner: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
});
