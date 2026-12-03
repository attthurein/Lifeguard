import { z } from 'zod';

export const UuidSchema = z.string().uuid();

export const CurrencyCodeSchema = z
  .string()
  .regex(/^[A-Z]{3}$/, 'Currency code must be a 3-letter ISO 4217 code');

export const LocalDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Local financial date must use YYYY-MM-DD format');

export const UtcTimestampSchema = z.string().datetime({ offset: false });

export const MinorUnitAmountSchema = z.number().int().safe();
export const PositiveMinorUnitAmountSchema = MinorUnitAmountSchema.positive();

export const MoneySchema = z.object({
  amountMinor: MinorUnitAmountSchema,
  currencyCode: CurrencyCodeSchema,
});
export type Money = z.infer<typeof MoneySchema>;

export const CurrencyMetadataSchema = z.object({
  code: CurrencyCodeSchema,
  name: z.string().min(1),
  symbol: z.string().min(1),
  minorUnitExponent: z.number().int().min(0).max(4),
  defaultDisplayDecimals: z.number().int().min(0).max(4),
  isActive: z.boolean(),
});
export type CurrencyMetadata = z.infer<typeof CurrencyMetadataSchema>;
