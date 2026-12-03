import type { DatabaseAdapter } from '../connection/types';

export interface SeedCurrency {
  code: string;
  name: string;
  symbol: string;
  minorUnitExponent: number;
  defaultDisplayDecimals: number;
}

/**
 * ISO 4217 standard currency definitions with accurate minor unit exponents
 * (e.g., JPY/KRW/VND = 0, KWD/BHD/OMR = 3, MMK = 2 stored / 0 displayed).
 */
export const DEFAULT_CURRENCIES: readonly SeedCurrency[] = [
  { code: 'MMK', name: 'Myanmar Kyat', symbol: 'Ks', minorUnitExponent: 2, defaultDisplayDecimals: 0 },
  { code: 'USD', name: 'US Dollar', symbol: '$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'THB', name: 'Thai Baht', symbol: '฿', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', minorUnitExponent: 0, defaultDisplayDecimals: 0 },
  { code: 'GBP', name: 'British Pound', symbol: '£', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp', minorUnitExponent: 2, defaultDisplayDecimals: 0 },
  { code: 'VND', name: 'Vietnamese Dong', symbol: '₫', minorUnitExponent: 0, defaultDisplayDecimals: 0 },
  { code: 'PHP', name: 'Philippine Peso', symbol: '₱', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'KHR', name: 'Cambodian Riel', symbol: '៛', minorUnitExponent: 2, defaultDisplayDecimals: 0 },
  { code: 'LAK', name: 'Lao Kip', symbol: '₭', minorUnitExponent: 2, defaultDisplayDecimals: 0 },
  { code: 'BND', name: 'Brunei Dollar', symbol: 'B$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'TWD', name: 'New Taiwan Dollar', symbol: 'NT$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', minorUnitExponent: 0, defaultDisplayDecimals: 0 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'QAR', name: 'Qatari Riyal', symbol: 'QR', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'KD', minorUnitExponent: 3, defaultDisplayDecimals: 3 },
  { code: 'BHD', name: 'Bahraini Dinar', symbol: 'BD', minorUnitExponent: 3, defaultDisplayDecimals: 3 },
  { code: 'OMR', name: 'Omani Rial', symbol: 'OMR', minorUnitExponent: 3, defaultDisplayDecimals: 3 },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'CZK', name: 'Czech Koruna', symbol: 'Kč', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'HUF', name: 'Hungarian Forint', symbol: 'Ft', minorUnitExponent: 2, defaultDisplayDecimals: 0 },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'NPR', name: 'Nepalese Rupee', symbol: 'Rs', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs', minorUnitExponent: 2, defaultDisplayDecimals: 2 },
] as const;

export function seedCurrencies(db: DatabaseAdapter): void {
  db.transaction(() => {
    for (const c of DEFAULT_CURRENCIES) {
      db.execute(
        `INSERT OR IGNORE INTO currencies
         (code, name, symbol, minor_unit_exponent, default_display_decimals, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [c.code, c.name, c.symbol, c.minorUnitExponent, c.defaultDisplayDecimals]
      );
    }
  });
}
