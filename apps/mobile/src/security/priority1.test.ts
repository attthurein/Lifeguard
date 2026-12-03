import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearPersistedFinancialData,
  createMemoryPersistenceDriver,
  initializeLocalPersistence,
  persistAppStateNow,
  persistFinancialNow,
  stopPersistenceSubscriptions,
} from '../services/localPersistence';
import { useAppStore } from '../store/useAppStore';
import { useFinancialStore } from '../store/useFinancialStore';
import {
  pickBackupFile,
  saveBackupFile,
  type NativeBackupFileAdapter,
} from './backupFileService';
import {
  authenticateWithBiometrics,
  getBiometricCapabilities,
  type BiometricAuthAdapter,
} from './biometricAuth';

describe('Priority 1: Local Persistence, Native Backup & Biometric Unlock', () => {
  afterEach(() => {
    stopPersistenceSubscriptions();
    useFinancialStore.getState().clearAllFinancialData();
    useFinancialStore.getState().resetOnboarding();
    useAppStore.getState().disablePinLock();
  });

  it('persists and hydrates financial BigInt state, custom categories, preferences, and cold-start lock', async () => {
    const driver = createMemoryPersistenceDriver();

    // Populate stores as an active user session
    useFinancialStore.getState().completeOnboarding({
      displayName: 'Ko Min',
      countryCode: 'MM',
      householdName: 'Min Household',
      dependentsCount: 2,
      currencyCode: 'MMK',
    });
    useFinancialStore.getState().addIncome({
      id: 'inc-p1',
      name: 'Monthly Salary',
      incomeType: 'salary',
      accountId: 'bank',
      amountMinor: 150000000n,
      currencyCode: 'MMK',
      frequency: 'monthly',
      isActive: true,
      date: '2026-12-01',
    });
    useFinancialStore.getState().addCustomCategory({
      label: 'Coffee & Tea',
      kind: 'expense',
      defaultExpenseType: 'discretionary',
    });

    useAppStore.getState().setLanguage('my');
    useAppStore.getState().setThemeMode('light');
    useAppStore.getState().enablePinLock({ saltHex: 'abcd', hashHex: '12345678' });
    useAppStore.getState().setBiometricEnabled(true);

    await persistFinancialNow(driver);
    await persistAppStateNow(driver);

    // Simulate cold app restart by wiping in-memory stores
    useFinancialStore.getState().clearAllFinancialData();
    useFinancialStore.getState().resetOnboarding();
    useAppStore.getState().setLanguage('en');
    useAppStore.getState().setThemeMode('dark');
    useAppStore.getState().disablePinLock();

    const onLanguageRestored = vi.fn();
    const res = await initializeLocalPersistence({ driver, onLanguageRestored });

    expect(res.restoredFinancial).toBe(true);
    expect(res.restoredPrefs).toBe(true);
    expect(res.restoredSecurity).toBe(true);
    expect(onLanguageRestored).toHaveBeenCalledWith('my');

    const fin = useFinancialStore.getState();
    expect(fin.onboardingCompleted).toBe(true);
    expect(fin.displayName).toBe('Ko Min');
    expect(fin.incomes).toHaveLength(1);
    expect(fin.incomes[0]?.amountMinor).toBe(150000000n);
    expect(fin.categories.some((c) => c.label === 'Coffee & Tea')).toBe(true);

    const app = useAppStore.getState();
    expect(app.themeMode).toBe('light');
    expect(app.language).toBe('my');
    expect(app.appLockEnabled).toBe(true);
    expect(app.biometricEnabled).toBe(true);
    // Security requirement: app starts locked when PIN lock is enabled
    expect(app.isLocked).toBe(true);

    // Clearing persisted financial data removes vault cleanly
    await clearPersistedFinancialData(driver);
    useFinancialStore.getState().clearAllFinancialData();
    const resAfterClear = await initializeLocalPersistence({ driver });
    expect(resAfterClear.restoredFinancial).toBe(false);
  });

  it('exports and imports encrypted backup files through the native file & share adapter', async () => {
    const written = new Map<string, string>();
    const shareSpy = vi.fn(async () => undefined);

    const adapter: NativeBackupFileAdapter = {
      async writeTempFile(filename, content) {
        const uri = `file:///cache/${filename}`;
        written.set(uri, content);
        return uri;
      },
      async canShare() {
        return true;
      },
      shareFile: shareSpy,
      async pickDocument() {
        return {
          name: 'lifeguard-backup-2026-12-03.lgb.json',
          content: '{"manifest":{"app":"Lifeguard Finance"}}',
        };
      },
    };

    const saveRes = await saveBackupFile('{"encrypted":true}', 'lifeguard-backup.lgb.json', adapter);
    expect(saveRes.saved).toBe(true);
    expect(saveRes.method).toBe('native-share');
    expect(saveRes.uri).toBe('file:///cache/lifeguard-backup.lgb.json');
    expect(written.get('file:///cache/lifeguard-backup.lgb.json')).toBe('{"encrypted":true}');
    expect(shareSpy).toHaveBeenCalledTimes(1);

    const picked = await pickBackupFile(adapter);
    expect(picked?.name).toBe('lifeguard-backup-2026-12-03.lgb.json');
    expect(picked?.content).toContain('Lifeguard Finance');
  });

  it('detects biometric hardware capabilities and handles biometric authentication results', async () => {
    const faceIdAdapter: BiometricAuthAdapter = {
      hasHardwareAsync: async () => true,
      isEnrolledAsync: async () => true,
      supportedAuthenticationTypesAsync: async () => [2], // Facial recognition
      authenticateAsync: async () => ({ success: true }),
    };

    const caps = await getBiometricCapabilities(faceIdAdapter);
    expect(caps).toEqual({
      available: true,
      hasHardware: true,
      isEnrolled: true,
      kind: 'face',
    });

    const authOk = await authenticateWithBiometrics({
      promptMessage: 'Unlock Lifeguard Finance',
      adapter: faceIdAdapter,
    });
    expect(authOk).toEqual({ ok: true, error: undefined });

    const failedAdapter: BiometricAuthAdapter = {
      ...faceIdAdapter,
      authenticateAsync: async () => ({ success: false, error: 'user_cancel' }),
    };
    const authFail = await authenticateWithBiometrics({
      promptMessage: 'Unlock Lifeguard Finance',
      adapter: failedAdapter,
    });
    expect(authFail).toEqual({ ok: false, error: 'user_cancel' });
  });
});
