import { z } from 'zod';

export const ThemeModeSchema = z.enum(['dark', 'light', 'system']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const LanguageCodeSchema = z.enum(['en', 'my']);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const SupportedCurrencyCodeSchema = z.enum([
  'MMK',
  'USD',
  'EUR',
  'THB',
  'SGD',
  'JPY',
  'GBP',
  'MYR',
  'IDR',
  'VND',
  'PHP',
  'KHR',
  'LAK',
  'BND',
  'CNY',
  'HKD',
  'TWD',
  'KRW',
  'INR',
  'AUD',
  'NZD',
  'CAD',
  'CHF',
  'AED',
  'SAR',
  'QAR',
  'KWD',
  'BHD',
  'OMR',
  'SEK',
  'NOK',
  'DKK',
  'BRL',
  'MXN',
  'ZAR',
  'TRY',
  'PLN',
  'CZK',
  'HUF',
  'BDT',
  'LKR',
  'NPR',
  'PKR',
]);
export type SupportedCurrencyCode = z.infer<typeof SupportedCurrencyCodeSchema>;

export const LiquidityTypeSchema = z.enum(['liquid', 'semi_liquid', 'illiquid']);
export type LiquidityType = z.infer<typeof LiquidityTypeSchema>;

export const ExpenseTypeSchema = z.enum(['essential', 'discretionary']);
export type ExpenseType = z.infer<typeof ExpenseTypeSchema>;

export const IncomeTypeSchema = z.enum([
  'salary',
  'business',
  'freelance',
  'rental',
  'passive',
  'pension',
  'other',
]);
export type IncomeType = z.infer<typeof IncomeTypeSchema>;

export const RecurrenceFrequencySchema = z.enum([
  'weekly',
  'biweekly',
  'monthly',
  'quarterly',
  'yearly',
  'irregular',
]);
export type RecurrenceFrequency = z.infer<typeof RecurrenceFrequencySchema>;

export const ScenarioTypeSchema = z.enum([
  'job_loss',
  'temporary_inability_to_work',
  'permanent_disability',
  'income_reduction',
  'medical_emergency',
  'breadwinner_loss',
  'custom',
]);
export type ScenarioType = z.infer<typeof ScenarioTypeSchema>;
