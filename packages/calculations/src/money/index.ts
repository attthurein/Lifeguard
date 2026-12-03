export class CurrencyMismatchError extends Error {
  constructor(
    public readonly expectedCurrency: string,
    public readonly actualCurrency: string
  ) {
    super(
      `Currency mismatch: cannot combine ${expectedCurrency} and ${actualCurrency} without an explicit exchange rate snapshot.`
    );
    this.name = 'CurrencyMismatchError';
  }
}

export class InvalidMonetaryInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidMonetaryInputError';
  }
}

export interface ExactMoney {
  amountMinor: bigint;
  currencyCode: string;
}

export interface ExchangeRateSnapshot {
  baseCurrency: string;
  targetCurrency: string;
  /** Exact decimal string, e.g. "4500.25" (1 baseCurrency = rateDecimal targetCurrency) */
  rateDecimal: string;
  rateDate: string;
  rateSource: string;
  isUserEntered: boolean;
}

export function money(amountMinor: bigint | number, currencyCode: string): ExactMoney {
  if (typeof amountMinor === 'number' && (!Number.isInteger(amountMinor) || !Number.isSafeInteger(amountMinor))) {
    throw new InvalidMonetaryInputError(
      `Monetary minor-unit amount must be a safe integer or BigInt, received: ${amountMinor}`
    );
  }
  if (!/^[A-Z]{3}$/.test(currencyCode)) {
    throw new InvalidMonetaryInputError(`Invalid ISO 4217 currency code: ${currencyCode}`);
  }
  return {
    amountMinor: typeof amountMinor === 'bigint' ? amountMinor : BigInt(amountMinor),
    currencyCode,
  };
}

export function assertSameCurrency(a: ExactMoney, b: ExactMoney): void {
  if (a.currencyCode !== b.currencyCode) {
    throw new CurrencyMismatchError(a.currencyCode, b.currencyCode);
  }
}

export function addMoney(a: ExactMoney, b: ExactMoney): ExactMoney {
  assertSameCurrency(a, b);
  return { amountMinor: a.amountMinor + b.amountMinor, currencyCode: a.currencyCode };
}

export function subtractMoney(a: ExactMoney, b: ExactMoney): ExactMoney {
  assertSameCurrency(a, b);
  return { amountMinor: a.amountMinor - b.amountMinor, currencyCode: a.currencyCode };
}

export function sumMoney(items: readonly ExactMoney[], currencyCode: string): ExactMoney {
  let total = 0n;
  for (const item of items) {
    if (item.currencyCode !== currencyCode) {
      throw new CurrencyMismatchError(currencyCode, item.currencyCode);
    }
    total += item.amountMinor;
  }
  return { amountMinor: total, currencyCode };
}

/**
 * Deterministic half-away-from-zero integer division for exact rational arithmetic.
 */
export function divideRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) {
    throw new InvalidMonetaryInputError('Division by zero in monetary arithmetic');
  }
  const sign = (numerator < 0n) !== (denominator < 0n) ? -1n : 1n;
  const absNum = numerator < 0n ? -numerator : numerator;
  const absDen = denominator < 0n ? -denominator : denominator;
  const quotient = absNum / absDen;
  const remainder = absNum % absDen;
  const rounded = remainder * 2n >= absDen ? quotient + 1n : quotient;
  return sign * rounded;
}

/**
 * Formats an exact rational (numerator / denominator) to a fixed decimal string (e.g. "3.5")
 * without using IEEE-754 floating-point division.
 */
export function formatExactRatio(
  numerator: bigint,
  denominator: bigint,
  decimalPlaces = 1
): string {
  if (denominator === 0n) {
    throw new InvalidMonetaryInputError('Division by zero in ratio formatting');
  }
  const scale = 10n ** BigInt(decimalPlaces);
  const scaled = divideRoundHalfUp(numerator * scale, denominator);
  const isNegative = scaled < 0n;
  const absScaled = isNegative ? -scaled : scaled;
  if (decimalPlaces === 0) {
    return `${isNegative ? '-' : ''}${absScaled.toString()}`;
  }
  const intPart = absScaled / scale;
  const fracPart = (absScaled % scale).toString().padStart(decimalPlaces, '0');
  return `${isNegative ? '-' : ''}${intPart.toString()}.${fracPart}`;
}

export function parseDecimalToRational(decimalStr: string): {
  numerator: bigint;
  denominator: bigint;
} {
  const trimmed = decimalStr.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new InvalidMonetaryInputError(`Invalid positive decimal string: "${decimalStr}"`);
  }
  const [intPart = '0', fracPart = ''] = trimmed.split('.');
  const denominator = 10n ** BigInt(fracPart.length);
  const numerator = BigInt(`${intPart}${fracPart}`);
  if (numerator === 0n) {
    throw new InvalidMonetaryInputError('Exchange rate must be greater than zero');
  }
  return { numerator, denominator };
}

/**
 * Converts money from baseCurrency to targetCurrency using an explicit ExchangeRateSnapshot
 * and exact BigInt rational scaling between minor-unit exponents.
 */
export function convertMoney(
  source: ExactMoney,
  rate: ExchangeRateSnapshot,
  baseExponent: number,
  targetExponent: number
): ExactMoney {
  if (source.currencyCode !== rate.baseCurrency) {
    throw new CurrencyMismatchError(rate.baseCurrency, source.currencyCode);
  }
  const { numerator, denominator } = parseDecimalToRational(rate.rateDecimal);
  const expDiff = targetExponent - baseExponent;

  let scaledNum = source.amountMinor * numerator;
  let scaledDen = denominator;
  if (expDiff > 0) {
    scaledNum *= 10n ** BigInt(expDiff);
  } else if (expDiff < 0) {
    scaledDen *= 10n ** BigInt(-expDiff);
  }

  return {
    amountMinor: divideRoundHalfUp(scaledNum, scaledDen),
    currencyCode: rate.targetCurrency,
  };
}
