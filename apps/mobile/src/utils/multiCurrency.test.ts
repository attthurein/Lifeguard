import { describe, expect, it } from 'vitest';
import { formatAmountInputWithCommas, parseDisplayAmountToMinor } from './formatMoney';
import {
  convertMinorAmount,
  getExchangeRate,
  summarizeCurrenciesInUse,
} from './multiCurrency';
import { useFinancialStore } from '../store/useFinancialStore';

describe('Multi-Currency & Auto-Comma Formatting', () => {
  it('formats numeric input strings with thousand commas while preserving decimals', () => {
    expect(formatAmountInputWithCommas('')).toBe('');
    expect(formatAmountInputWithCommas('1000')).toBe('1,000');
    expect(formatAmountInputWithCommas('1500000')).toBe('1,500,000');
    expect(formatAmountInputWithCommas('1,500,000.50')).toBe('1,500,000.50');
    expect(formatAmountInputWithCommas('4500.')).toBe('4,500.');
    expect(parseDisplayAmountToMinor(formatAmountInputWithCommas('1500000'), 'MMK')).toBe(
      150_000_000n
    );
  });

  it('resolves direct, reciprocal, and fallback offline exchange rates accurately', () => {
    expect(getExchangeRate('MMK', 'MMK', {})).toBe(1);
    expect(getExchangeRate('USD', 'MMK', { 'USD->MMK': 4600 })).toBe(4600);
    expect(getExchangeRate('MMK', 'USD', { 'USD->MMK': 4600 })).toBeCloseTo(1 / 4600, 10);
    expect(getExchangeRate('USD', 'MMK', {})).toBe(4500);
  });

  it('converts BigInt minor units cleanly across same and different exponents', () => {
    // 100.00 USD (exp 2 -> 10000n) at 4500 MMK/USD -> 450,000.00 MMK (exp 2 -> 45000000n)
    expect(convertMinorAmount(10_000n, 'USD', 'MMK', { 'USD->MMK': 4500 })).toBe(45_000_000n);

    // -100.00 USD -> -450,000.00 MMK
    expect(convertMinorAmount(-10_000n, 'USD', 'MMK', { 'USD->MMK': 4500 })).toBe(-45_000_000n);

    // 15500 JPY (exp 0 -> 15500n) at 155 JPY/USD -> 100.00 USD (exp 2 -> 10000n)
    expect(convertMinorAmount(15_500n, 'JPY', 'USD', { 'USD->JPY': 155 })).toBe(10_000n);
  });

  it('summarizes active currencies and persists custom exchange rates in store snapshots', () => {
    const summary = summarizeCurrenciesInUse({
      activeCurrency: 'MMK',
      incomes: [{ currencyCode: 'MMK' }, { currencyCode: 'USD' }],
      expenses: [{ currencyCode: 'MMK' }],
      transfers: [],
      assets: [{ currencyCode: 'USD' }, { currencyCode: 'THB' }],
      liabilities: [],
    });

    expect(summary.map((s) => s.code)).toEqual(['MMK', 'USD', 'THB']);
    expect(summary.find((s) => s.code === 'MMK')?.count).toBe(2);
    expect(summary.find((s) => s.code === 'USD')?.count).toBe(2);

    const store = useFinancialStore.getState();
    store.setExchangeRate('USD', 'MMK', 4750);
    store.setShowConsolidatedCurrencies(true);

    const exported = useFinancialStore.getState().exportSnapshotJson();
    store.resetExchangeRates();
    store.setShowConsolidatedCurrencies(false);
    expect(useFinancialStore.getState().customExchangeRates).toEqual({});

    useFinancialStore.getState().importSnapshotJson(exported);
    expect(useFinancialStore.getState().customExchangeRates['USD->MMK']).toBe(4750);
    expect(useFinancialStore.getState().showConsolidatedCurrencies).toBe(true);
  });
});
