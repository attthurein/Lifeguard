import { describe, expect, it } from 'vitest';
import { darkColors, layout, lightColors, radius, spacing, typography } from './index';

describe('design-tokens', () => {
  it('defines identical token keys for dark and light themes', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  it('uses a 4-point spacing grid and accessible touch target', () => {
    expect(spacing.xs).toBe(4);
    expect(spacing.lg).toBe(16);
    expect(layout.minTouchTarget).toBeGreaterThanOrEqual(44);
    expect(radius.card).toBe(16);
  });

  it('configures tabular numerals for financial amounts', () => {
    expect(typography.financialAmount.fontVariant).toContain('tabular-nums');
  });
});
