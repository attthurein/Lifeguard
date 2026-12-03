import { describe, expect, it } from 'vitest';
import {
  LocalDateSchema,
  MoneySchema,
  PositiveMinorUnitAmountSchema,
  SupportedCurrencyCodeSchema,
  UuidSchema,
} from './index';

describe('contracts schemas', () => {
  it('validates integer minor-unit money and rejects floats', () => {
    expect(MoneySchema.safeParse({ amountMinor: 50000000, currencyCode: 'MMK' }).success).toBe(true);
    expect(MoneySchema.safeParse({ amountMinor: 100.5, currencyCode: 'USD' }).success).toBe(false);
    expect(PositiveMinorUnitAmountSchema.safeParse(0).success).toBe(false);
  });

  it('validates local dates and UUIDs strictly', () => {
    expect(LocalDateSchema.safeParse('2026-12-03').success).toBe(true);
    expect(LocalDateSchema.safeParse('2026-12-03T09:30:00Z').success).toBe(false);
    expect(UuidSchema.safeParse('550e8400-e29b-41d4-a716-446655440000').success).toBe(true);
    expect(SupportedCurrencyCodeSchema.safeParse('MMK').success).toBe(true);
  });
});
