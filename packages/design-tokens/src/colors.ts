export interface ColorPalette {
  background: string;
  secondaryBackground: string;
  surface: string;
  surfaceElevated: string;
  primary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  critical: string;
}

export const darkColors: ColorPalette = {
  background: '#101827',
  secondaryBackground: '#172338',
  surface: '#243650',
  surfaceElevated: '#2B405D',
  primary: '#73A9FF',
  accent: '#38D9A9',
  textPrimary: '#F8FAFC',
  textSecondary: '#A9BDD9',
  textMuted: '#8194B2',
  border: '#354966',
  success: '#38D9A9',
  warning: '#FFB454',
  critical: '#FF647C',
};

export const lightColors: ColorPalette = {
  background: '#F4F7FC',
  secondaryBackground: '#EAF0F8',
  surface: '#FFFFFF',
  surfaceElevated: '#F8FAFC',
  primary: '#2563EB',
  accent: '#0D9488',
  textPrimary: '#101827',
  textSecondary: '#4B5E78',
  textMuted: '#7B8FA8',
  border: '#D8E2EE',
  success: '#15865C',
  warning: '#D97706',
  critical: '#DC3B54',
};

export const colorThemes = {
  dark: darkColors,
  light: lightColors,
} as const;
