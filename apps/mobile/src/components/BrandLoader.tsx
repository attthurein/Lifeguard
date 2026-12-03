import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { EMBLEM_TRANSPARENT_ASSET } from './BrandLogo';

export interface BrandLoaderProps {
  /** Outer ring diameter in dp. Defaults to 88. */
  size?: number;
  /** Optional calm status message displayed below the loader. */
  label?: string;
  /** Whether to show "Lifeguard Finance" wordmark under the ring. Defaults to false. */
  showBrandName?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Calm, fintech-grade branded loading indicator:
 * A steady transparent Lifeguard Finance shield emblem centered inside
 * a smooth rotating Primary Blue / Protective Teal circular arc ring.
 */
export function BrandLoader({
  size = 88,
  label,
  showBrandName = false,
  style,
}: BrandLoaderProps) {
  const { colors, spacing, typography } = useTheme();
  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1250,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.92,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    spinLoop.start();
    pulseLoop.start();
    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [pulseAnim, spinAnim]);

  const rotate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const strokeWidth = Math.max(2.5, Math.round(size * 0.04));
  const emblemSize = Math.round(size * 0.56);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? 'Loading Lifeguard Finance'}
      style={[styles.container, { gap: spacing.sm }, style]}
    >
      <View style={[styles.ringWrapper, { width: size, height: size }]}>
        {/* Subtle static track ring */}
        <View
          style={[
            styles.trackRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: strokeWidth,
              borderColor: colors.border,
            },
          ]}
        />
        {/* Smooth rotating primary-to-teal arc */}
        <Animated.View
          style={[
            styles.arcRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: strokeWidth,
              borderTopColor: colors.primary,
              borderRightColor: colors.accent,
              borderBottomColor: 'transparent',
              borderLeftColor: 'transparent',
              transform: [{ rotate }],
            },
          ]}
        />
        {/* Centered transparent Lifeguard emblem with gentle breathing scale */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <Image
            source={EMBLEM_TRANSPARENT_ASSET}
            resizeMode="contain"
            style={{ width: emblemSize, height: emblemSize }}
          />
        </Animated.View>
      </View>

      {showBrandName && (
        <Text style={[styles.brandName, { color: colors.textPrimary }]}>
          Lifeguard <Text style={[styles.brandAccent, { color: colors.primary }]}>Finance</Text>
        </Text>
      )}

      {label ? (
        <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

export interface BrandLoadingOverlayProps {
  visible: boolean;
  label?: string;
  showBrandName?: boolean;
  /** Solid background (for startup splash) vs translucent backdrop (for in-app actions). */
  solid?: boolean;
}

export function BrandLoadingOverlay({
  visible,
  label,
  showBrandName = false,
  solid = false,
}: BrandLoadingOverlayProps) {
  const { colors, resolvedScheme } = useTheme();

  if (!visible) return null;

  const backdropColor = solid
    ? colors.background
    : resolvedScheme === 'dark'
      ? 'rgba(16, 24, 39, 0.88)'
      : 'rgba(244, 247, 252, 0.90)';

  return (
    <View style={[styles.overlay, { backgroundColor: backdropColor }]}>
      <BrandLoader size={96} label={label} showBrandName={showBrandName} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackRing: {
    position: 'absolute',
    opacity: 0.35,
  },
  arcRing: {
    position: 'absolute',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  brandAccent: {
    fontWeight: '400',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
