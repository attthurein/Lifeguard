import type { LanguageCode } from '@lifeguard/contracts';
import type { DatabaseAdapter } from '../connection/types';

export interface UserProfileRecord {
  id: string;
  display_name: string;
  date_of_birth: string | null;
  country_code: string | null;
  preferred_currency: string;
  preferred_language: LanguageCode;
  timezone: string | null;
  created_at: string;
  updated_at: string;
}

const FORBIDDEN_SETTING_KEYS = new Set([
  'database_key',
  'dek',
  'encryption_key',
  'pin',
  'backup_password',
]);

export class ProfileRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  setSetting(id: string, key: string, value: string): void {
    if (FORBIDDEN_SETTING_KEYS.has(key.toLowerCase())) {
      throw new Error(`Security violation: "${key}" must never be stored in app_settings`);
    }
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO app_settings (id, setting_key, setting_value, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(setting_key) DO UPDATE SET
         setting_value = excluded.setting_value,
         updated_at = excluded.updated_at`,
      [id, key, value, now]
    );
  }

  getSetting(key: string): string | null {
    const res = this.db.execute<{ setting_value: string }>(
      'SELECT setting_value FROM app_settings WHERE setting_key = ?',
      [key]
    );
    return res.rows[0]?.setting_value ?? null;
  }

  upsertProfile(input: {
    id: string;
    displayName: string;
    dateOfBirth?: string | null;
    countryCode?: string | null;
    preferredCurrency: string;
    preferredLanguage: LanguageCode;
    timezone?: string | null;
  }): UserProfileRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO user_profiles
       (id, display_name, date_of_birth, country_code, preferred_currency, preferred_language, timezone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         display_name = excluded.display_name,
         date_of_birth = excluded.date_of_birth,
         country_code = excluded.country_code,
         preferred_currency = excluded.preferred_currency,
         preferred_language = excluded.preferred_language,
         timezone = excluded.timezone,
         updated_at = excluded.updated_at`,
      [
        input.id,
        input.displayName,
        input.dateOfBirth ?? null,
        input.countryCode ?? null,
        input.preferredCurrency,
        input.preferredLanguage,
        input.timezone ?? null,
        now,
        now,
      ]
    );
    const saved = this.getProfile(input.id);
    if (!saved) {
      throw new Error('Failed to load saved user profile');
    }
    return saved;
  }

  getProfile(id: string): UserProfileRecord | null {
    const res = this.db.execute<UserProfileRecord>(
      'SELECT * FROM user_profiles WHERE id = ?',
      [id]
    );
    return res.rows[0] ?? null;
  }
}
