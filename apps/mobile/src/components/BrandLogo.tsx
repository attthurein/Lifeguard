import React from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export const EMBLEM_TRANSPARENT_ASSET = require('../../assets/brand/emblem-transparent.png');

export interface BrandLogoProps {
  /**
   * 'icon' renders only the transparent floating shield emblem (zero background box).
   * 'lockup' renders the transparent emblem + crisp native "Lifeguard Finance" wordmark
   * (and optional "Protect Your Future." tagline), seamlessly matching any dark or light surface.
   */
  variant?: 'icon' | 'lockup';
  /** Emblem size in dp. Defaults to 64 for 'icon' and 76 for 'lockup'. */
  size?: number;
  /** Whether to show the "Protect Your Future." tagline under the lockup. Defaults to true. */
  showTagline?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function BrandLogo({
  variant = 'icon',
  size,
  showTagline = true,
  style,
}: BrandLogoProps) {
  const { colors, spacing } = useTheme();
  const emblemSize = size ?? (variant === 'lockup' ? 76 : 64);

  if (variant === 'icon') {
    return (
      <View
        accessible
        accessibilityLabel="Lifeguard Finance"
        style={[styles.center, style]}
      >
        <Image
          source={EMBLEM_TRANSPARENT_ASSET}
          resizeMode="contain"
          style={{ width: emblemSize, height: emblemSize }}
        />
      </View>
    );
  }

  const wordmarkSize = Math.max(20, Math.round(emblemSize * 0.3));
  const taglineSize = Math.max(12, Math.round(wordmarkSize * 0.56));

  return (
    <View
      accessible
      accessibilityLabel="Lifeguard Finance — Protect Your Future."
      style={[styles.center, { gap: spacing.xs }, style]}
    >
      <Image
        source={EMBLEM_TRANSPARENT_ASSET}
        resizeMode="contain"
        style={{ width: emblemSize, height: emblemSize }}
      />
      <Text
        style={[
          styles.wordmark,
          {
            fontSize: wordmarkSize,
            lineHeight: Math.round(wordmarkSize * 1.25),
            color: colors.textPrimary,
          },
        ]}
      >
        Lifeguard{' '}
        <Text style={[styles.wordmarkLight, { color: colors.primary }]}>Finance</Text>
      </Text>
      {showTagline && (
        <Text
          style={[
            styles.tagline,
            {
              fontSize: taglineSize,
              lineHeight: Math.round(taglineSize * 1.35),
              color: colors.textSecondary,
            },
          ]}
        >
          Protect Your Future.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  wordmarkLight: {
    fontWeight: '400',
  },
  tagline: {
    fontWeight: '400',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
});
