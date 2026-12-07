import { DEFAULT_CURRENCIES } from '@lifeguard/database';

const CURRENCY_MAP = new Map(DEFAULT_CURRENCIES.map((c) => [c.code, c]));

export function getCurrencyMeta(currencyCode: string) {
  return (
    CURRENCY_MAP.get(currencyCode) ?? {
      code: currencyCode,
      name: currencyCode,
      symbol: currencyCode,
      minorUnitExponent: 2,
      defaultDisplayDecimals: 2,
    }
  );
}

/**
 * Parses a user-entered decimal string (e.g. "500000" or "100.50") into exact BigInt minor units
 * without floating-point multiplication.
 */
export function parseDisplayAmountToMinor(input: string, currencyCode: string): bigint | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }
  const meta = getCurrencyMeta(currencyCode);
  const [intPart = '0', rawFrac = ''] = cleaned.split('.');
  const exp = meta.minorUnitExponent;
  if (rawFrac.length > exp) {
    return null;
  }
  const paddedFrac = rawFrac.padEnd(exp, '0');
  return BigInt(`${intPart}${paddedFrac}`);
}

/**
 * Formats exact BigInt minor units for display honoring ISO 4217 storage exponent
 * and currency-specific display decimals (e.g. MMK stored at exponent 2, displayed with 0 decimals).
 */
export function formatMinorAmount(
  amountMinor: bigint,
  currencyCode: string,
  options?: { hidden?: boolean; showSign?: boolean }
): string {
  if (options?.hidden) {
    return '••••••';
  }

  const meta = getCurrencyMeta(currencyCode);
  const isNegative = amountMinor < 0n;
  const abs = isNegative ? -amountMinor : amountMinor;
  const scale = 10n ** BigInt(meta.minorUnitExponent);
  const whole = abs / scale;
  const frac = abs % scale;

  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = isNegative ? '-' : options?.showSign && amountMinor > 0n ? '+' : '';

  if (meta.defaultDisplayDecimals === 0 || meta.minorUnitExponent === 0) {
    return `${sign}${wholeFormatted} ${meta.code}`;
  }

  const fracStr = frac
    .toString()
    .padStart(meta.minorUnitExponent, '0')
    .slice(0, meta.defaultDisplayDecimals);

  return `${sign}${wholeFormatted}.${fracStr} ${meta.code}`;
}

/**
 * Converts exact BigInt minor units into a plain editable numeric string (no commas or currency code)
 * for pre-filling edit forms without floating-point precision loss.
 */
export function minorAmountToInputString(amountMinor: bigint, currencyCode: string): string {
  const meta = getCurrencyMeta(currencyCode);
  const abs = amountMinor < 0n ? -amountMinor : amountMinor;
  const scale = 10n ** BigInt(meta.minorUnitExponent);
  const whole = abs / scale;
  const frac = abs % scale;

  if (meta.defaultDisplayDecimals === 0 || meta.minorUnitExponent === 0 || frac === 0n) {
    return whole.toString();
  }

  const fracStr = frac
    .toString()
    .padStart(meta.minorUnitExponent, '0')
    .slice(0, meta.defaultDisplayDecimals)
    .replace(/0+$/, '');

  return fracStr ? `${whole.toString()}.${fracStr}` : whole.toString();
}

/**
 * Formats a user-typed numeric string with thousand-separator commas while preserving
 * an in-progress decimal point (e.g. "1500000" -> "1,500,000", "1250.5" -> "1,250.5").
 */
export function formatAmountInputWithCommas(raw: string): string {
  const cleaned = raw.replace(/,/g, '').replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const dotIndex = cleaned.indexOf('.');
  const hasDot = dotIndex >= 0;
  const rawInt = hasDot ? cleaned.slice(0, dotIndex) : cleaned;
  const rawFrac = hasDot ? cleaned.slice(dotIndex + 1).replace(/\./g, '') : '';
  const normalizedInt = rawInt.replace(/^0+(?=\d)/, '');
  const formattedInt = (normalizedInt || (hasDot ? '0' : '')).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ','
  );
  return hasDot ? `${formattedInt}.${rawFrac}` : formattedInt;
}
