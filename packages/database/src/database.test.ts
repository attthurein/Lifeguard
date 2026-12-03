import { describe, expect, it } from 'vitest';
import { DATABASE_ENGINE_CONFIG } from './index';

describe('database foundation', () => {
  it('enforces SQLCipher and foreign keys in engine config', () => {
    expect(DATABASE_ENGINE_CONFIG.encryption).toBe('sqlcipher');
    expect(DATABASE_ENGINE_CONFIG.foreignKeysEnabled).toBe(true);
  });
});
