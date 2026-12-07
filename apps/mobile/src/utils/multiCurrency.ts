import type { SupportedCurrencyCode } from '@lifeguard/contracts';
import { DEFAULT_CURRENCIES } from '@lifeguard/database';
import type { SelectDropdownOption } from '../components/SelectDropdown';
import { getCurrencyMeta } from './formatMoney';

export const ISO_CURRENCY_DROPDOWN_OPTIONS: SelectDropdownOption[] = DEFAULT_CURRENCIES.map(
  (c) => ({
    value: c.code,
    label: `${c.code} (${c.symbol})`,
    subtitle: c.name,
    searchText: `${c.code} ${c.name} ${c.symbol}`,
    iconName: 'coins',
    tintColor: '#FFB454',
    tintBg: 'rgba(255, 180, 84, 0.16)',
  })
);

/**
 * Offline fallback reference rates expressed as units per 1 USD.
 * Users can override any currency pair manually in Settings -> Exchange Rates.
 */
export const DEFAULT_RATES_PER_USD: Record<string, number> = {
  USD: 1,
  MMK: 4500,
  THB: 35,
  SGD: 1.35,
  MYR: 4.45,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 155,
  CNY: 7.25,
  KRW: 1380,
  INR: 84,
  AUD: 1.53,
  CAD: 1.38,
  HKD: 7.8,
  VND: 25400,
  IDR: 15800,
  PHP: 58,
};

export function makeRatePairKey(fromCode: string, toCode: string): string {
  return `${fromCode.toUpperCase()}->${toCode.toUpperCase()}`;
}

/**
 * Resolves the exchange rate from `fromCode` to `toCode` (how many `toCode` units equal 1 `fromCode`).
 * Priority:
 * 1. Identity (1)
 * 2. Direct user custom rate ("FROM->TO")
 * 3. Reciprocal user custom rate (1 / "TO->FROM")
 * 4. Offline reference USD-hub ratio
 */
export function getExchangeRate(
  fromCode: string,
  toCode: string,
  customRates: Record<string, number> = {}
): number {
  const from = fromCode.toUpperCase();
  const to = toCode.toUpperCase();
  if (from === to) return 1;

  const direct = customRates[makeRatePairKey(from, to)];
  if (typeof direct === 'number' && Number.isFinite(direct) && direct > 0) {
    return direct;
  }

  const inverse = customRates[makeRatePairKey(to, from)];
  if (typeof inverse === 'number' && Number.isFinite(inverse) && inverse > 0) {
    return 1 / inverse;
  }

  const fromPerUsd = DEFAULT_RATES_PER_USD[from];
  const toPerUsd = DEFAULT_RATES_PER_USD[to];
  if (fromPerUsd && toPerUsd) {
    return toPerUsd / fromPerUsd;
  }

  return 1;
}

/**
 * Converts a BigInt minor-unit amount from `fromCurrency` to `toCurrency` while
 * accurately respecting each currency's ISO 4217 minor-unit exponent.
 */
export function convertMinorAmount(
  amountMinor: bigint,
  fromCurrency: string,
  toCurrency: string,
  customRates: Record<string, number> = {}
): bigint {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to || amountMinor === 0n) {
    return amountMinor;
  }

  const rate = getExchangeRate(from, to, customRates);
  if (!Number.isFinite(rate) || rate <= 0) {
    return amountMinor;
  }

  const fromExp = getCurrencyMeta(from).minorUnitExponent;
  const toExp = getCurrencyMeta(to).minorUnitExponent;

  // Scale rate by 1,000,000,000 (1e9) for exact integer reciprocal arithmetic
  const RATE_SCALE = 1_000_000_000n;
  const scaledRate = BigInt(Math.max(1, Math.round(rate * 1_000_000_000)));

  const isNegative = amountMinor < 0n;
  const abs = isNegative ? -amountMinor : amountMinor;

  let numerator = abs * scaledRate;
  let denominator = RATE_SCALE;

  if (toExp > fromExp) {
    numerator *= 10n ** BigInt(toExp - fromExp);
  } else if (fromExp > toExp) {
    denominator *= 10n ** BigInt(fromExp - toExp);
  }

  // Round to nearest minor unit
  const converted = (numerator + denominator / 2n) / denominator;
  return isNegative ? -converted : converted;
}

export interface CurrencyUsageSummary {
  code: SupportedCurrencyCode;
  count: number;
}

/**
 * Summarizes which currencies currently have financial records in the store,
 * always including the active display currency.
 */
export function summarizeCurrenciesInUse(params: {
  activeCurrency: SupportedCurrencyCode;
  incomes: Array<{ currencyCode: SupportedCurrencyCode }>;
  expenses: Array<{ currencyCode: SupportedCurrencyCode }>;
  transfers: Array<{ currencyCode: SupportedCurrencyCode }>;
  assets: Array<{ currencyCode: SupportedCurrencyCode }>;
  liabilities: Array<{ currencyCode: SupportedCurrencyCode }>;
}): CurrencyUsageSummary[] {
  const counts = new Map<SupportedCurrencyCode, number>();
  counts.set(params.activeCurrency, 0);

  const add = (list: Array<{ currencyCode: SupportedCurrencyCode }>) => {
    for (const item of list) {
      counts.set(item.currencyCode, (counts.get(item.currencyCode) ?? 0) + 1);
    }
  };

  add(params.incomes);
  add(params.expenses);
  add(params.transfers);
  add(params.assets);
  add(params.liabilities);

  return Array.from(counts.entries())
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => {
      if (a.code === params.activeCurrency) return -1;
      if (b.code === params.activeCurrency) return 1;
      return b.count - a.count;
    });
}
