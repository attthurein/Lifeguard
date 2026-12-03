import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import {
  colorThemes,
  layout,
  radius,
  spacing,
  typography as baseTypography,
  type ColorPalette,
} from '@lifeguard/design-tokens';
import type { LanguageCode, ThemeMode } from '@lifeguard/contracts';
import { useAppStore } from '../store/useAppStore';

export type TypographyScale = {
  display: { fontSize: number; fontWeight: '700'; lineHeight: number };
  heading1: { fontSize: number; fontWeight: '700'; lineHeight: number };
  heading2: { fontSize: number; fontWeight: '600'; lineHeight: number };
  heading3: { fontSize: number; fontWeight: '600'; lineHeight: number };
  bodyLarge: { fontSize: number; fontWeight: '400'; lineHeight: number };
  body: { fontSize: number; fontWeight: '400'; lineHeight: number };
  caption: { fontSize: number; fontWeight: '400'; lineHeight: number };
  financialAmount: {
    fontSize: number;
    fontWeight: '700';
    lineHeight: number;
    fontVariant: readonly ['tabular-nums'];
  };
};

/**
 * Myanmar script has tall stacked diacritics (ု ူ ှ ြ ိ ီ).
 * Generous 1.7x-1.85x lineHeight prevents top/bottom clipping and cramped lines.
 */
const myanmarTypography: TypographyScale = {
  display: { fontSize: 26, fontWeight: '700', lineHeight: 46 },
  heading1: { fontSize: 23, fontWeight: '700', lineHeight: 40 },
  heading2: { fontSize: 20, fontWeight: '600', lineHeight: 36 },
  heading3: { fontSize: 17, fontWeight: '600', lineHeight: 30 },
  bodyLarge: { fontSize: 15, fontWeight: '400', lineHeight: 28 },
  body: { fontSize: 14, fontWeight: '400', lineHeight: 26 },
  caption: { fontSize: 12, fontWeight: '400', lineHeight: 22 },
  financialAmount: {
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 42,
    fontVariant: ['tabular-nums'],
  },
};

export interface AppTheme {
  mode: ThemeMode;
  language: LanguageCode;
  resolvedScheme: 'dark' | 'light';
  colors: ColorPalette;
  spacing: typeof spacing;
  radius: typeof radius;
  layout: typeof layout;
  typography: TypographyScale;
}

const ThemeContext = createContext<AppTheme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeMode = useAppStore((s) => s.themeMode);
  const language = useAppStore((s) => s.language);
  const systemScheme = useColorScheme();

  const value = useMemo<AppTheme>(() => {
    const resolvedScheme: 'dark' | 'light' =
      themeMode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : themeMode;

    return {
      mode: themeMode,
      language,
      resolvedScheme,
      colors: colorThemes[resolvedScheme],
      spacing,
      radius,
      layout,
      typography: language === 'my' ? myanmarTypography : baseTypography,
    };
  }, [themeMode, language, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): AppTheme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
