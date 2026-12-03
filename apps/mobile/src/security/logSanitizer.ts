const REDACTED_KEYS = new Set([
  'amount',
  'amountminor',
  'amount_minor',
  'balance',
  'salary',
  'income',
  'expense',
  'outstanding',
  'key',
  'dek',
  'encryptionkey',
  'pin',
  'password',
  'token',
  'secret',
]);

/**
 * Strips any financial values, keys, PINs, or secrets before operational logging.
 */
export function sanitizeLogPayload(
  payload: Record<string, unknown>
): Record<string, string | number | boolean | null> {
  const safe: Record<string, string | number | boolean | null> = {};

  for (const [rawKey, value] of Object.entries(payload)) {
    const normalized = rawKey.toLowerCase().replace(/[^a-z_]/g, '');
    if (
      REDACTED_KEYS.has(normalized) ||
      normalized.includes('amount') ||
      normalized.includes('key') ||
      normalized.includes('secret') ||
      normalized.includes('password') ||
      normalized.includes('pin') ||
      normalized.includes('token')
    ) {
      safe[rawKey] = '[REDACTED]';
      continue;
    }

    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      safe[rawKey] = value;
    } else {
      safe[rawKey] = '[COMPLEX_REDACTED]';
    }
  }

  return safe;
}
