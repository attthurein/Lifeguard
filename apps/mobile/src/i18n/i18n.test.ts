import { describe, expect, it } from 'vitest';
import en from './locales/en.json';
import my from './locales/my.json';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return collectKeys(v as Record<string, unknown>, key);
    }
    return [key];
  });
}

describe('i18n locales', () => {
  it('keeps English and Myanmar translation keys in sync', () => {
    expect(collectKeys(en).sort()).toEqual(collectKeys(my).sort());
  });
});
