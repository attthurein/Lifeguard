import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from '../theme/ThemeProvider';

export function ToastBanner() {
  const { colors, radius, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useAppStore((s) => s.toast);
  const clearToast = useAppStore((s) => s.clearToast);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    if (!toast) return;
    opacity.setValue(0);
    translateY.setValue(12);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      clearToast();
    }, 2800);
    return () => clearTimeout(timer);
  }, [toast, clearToast, opacity, translateY]);

  if (!toast) return null;

  const accentColor =
    toast.tone === 'success'
      ? colors.success
      : toast.tone === 'error'
        ? colors.critical
        : colors.primary;

  const accentBg =
    toast.tone === 'success'
      ? 'rgba(56, 217, 169, 0.16)'
      : toast.tone === 'error'
        ? 'rgba(255, 100, 124, 0.16)'
        : 'rgba(79, 139, 255, 0.16)';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 12) + 84 }]}
    >
      <Animated.View
        style={[
          styles.animWrap,
          { opacity, transform: [{ translateY }] },
        ]}
      >
        <Pressable
          onPress={clearToast}
          style={[
            styles.banner,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <View
            style={[
              styles.iconPill,
              { backgroundColor: accentBg, borderRadius: radius.full },
            ]}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 size={16} color={accentColor} />
            ) : toast.tone === 'error' ? (
              <AlertCircle size={16} color={accentColor} />
            ) : (
              <Info size={16} color={accentColor} />
            )}
          </View>
          <Text
            numberOfLines={2}
            style={[
              typography.caption,
              { color: colors.textPrimary, flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '600' },
            ]}
          >
            {toast.message}
          </Text>
          <X size={14} color={colors.textMuted} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 1000,
  },
  animWrap: {
    width: '100%',
    maxWidth: 460,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    elevation: 8,
  },
  iconPill: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
