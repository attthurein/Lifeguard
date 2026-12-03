import { describe, expect, it } from 'vitest';
import { CALCULATION_ENGINE_VERSION } from './index';

describe('calculations foundation', () => {
  it('exports a semantic calculation engine version', () => {
    expect(CALCULATION_ENGINE_VERSION).toBe('1.0.0');
  });
});
