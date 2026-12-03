import { create } from 'zustand';
import type { LanguageCode, ThemeMode } from '@lifeguard/contracts';
import {
  DEFAULT_AUTO_LOCK_MS,
  type PinLockState,
  type PinRecord,
} from '../security/appLock';

export interface ToastMessage {
  message: string;
  tone: 'success' | 'info' | 'error';
}

export interface PersistedAppPrefs {
  themeMode: ThemeMode;
  language: LanguageCode;
  hideFinancialAmounts: boolean;
  autoLockMs: number;
  lastBackupAt: string | null;
  dailyReminderEnabled: boolean;
  policyExpiryReminderEnabled: boolean;
  recurringReminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  policyLeadDays: number;
  recurringLeadDays: number;
  alertHour: number;
  alertMinute: number;
}

export interface PersistedSecurityConfig {
  appLockEnabled: boolean;
  biometricEnabled: boolean;
  pinRecord: PinRecord | null;
  pinLockState?: PinLockState;
}

interface AppState {
  themeMode: ThemeMode;
  language: LanguageCode;
  hideFinancialAmounts: boolean;
  appLockEnabled: boolean;
  biometricEnabled: boolean;
  autoLockMs: number;
  pinRecord: PinRecord | null;
  pinLockState: PinLockState;
  isLocked: boolean;
  lastBackupAt: string | null;
  dailyReminderEnabled: boolean;
  policyExpiryReminderEnabled: boolean;
  recurringReminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  policyLeadDays: number;
  recurringLeadDays: number;
  alertHour: number;
  alertMinute: number;
  toast: ToastMessage | null;

  setThemeMode: (mode: ThemeMode) => void;
  setLanguage: (lang: LanguageCode) => void;
  toggleHideFinancialAmounts: () => void;
  enablePinLock: (record: PinRecord) => void;
  disablePinLock: () => void;
  setBiometricEnabled: (enabled: boolean) => void;
  setAutoLockMs: (ms: number) => void;
  setPinLockState: (state: PinLockState) => void;
  lockApp: () => void;
  unlockApp: () => void;
  setLastBackupAt: (iso: string) => void;
  setDailyReminderEnabled: (enabled: boolean) => void;
  setPolicyExpiryReminderEnabled: (enabled: boolean) => void;
  setRecurringReminderEnabled: (enabled: boolean) => void;
  setReminderHour: (hour: number) => void;
  setReminderSchedule: (schedule: {
    reminderHour?: number;
    reminderMinute?: number;
    policyLeadDays?: number;
    recurringLeadDays?: number;
    alertHour?: number;
    alertMinute?: number;
  }) => void;
  hydrateAppState: (prefs?: Partial<PersistedAppPrefs>, security?: Partial<PersistedSecurityConfig>) => void;
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  clearToast: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  themeMode: 'dark',
  language: 'en',
  hideFinancialAmounts: false,
  appLockEnabled: false,
  biometricEnabled: false,
  autoLockMs: DEFAULT_AUTO_LOCK_MS,
  pinRecord: null,
  pinLockState: { failedAttempts: 0, lockedUntilMs: 0 },
  isLocked: false,
  lastBackupAt: null,
  dailyReminderEnabled: false,
  policyExpiryReminderEnabled: false,
  recurringReminderEnabled: false,
  reminderHour: 20,
  reminderMinute: 0,
  policyLeadDays: 14,
  recurringLeadDays: 0,
  alertHour: 9,
  alertMinute: 0,
  toast: null,

  setThemeMode: (themeMode) => set({ themeMode }),
  setLanguage: (language) => set({ language }),
  toggleHideFinancialAmounts: () =>
    set((state) => ({ hideFinancialAmounts: !state.hideFinancialAmounts })),
  enablePinLock: (pinRecord) =>
    set({
      appLockEnabled: true,
      pinRecord,
      pinLockState: { failedAttempts: 0, lockedUntilMs: 0 },
      isLocked: false,
    }),
  disablePinLock: () =>
    set({
      appLockEnabled: false,
      biometricEnabled: false,
      pinRecord: null,
      pinLockState: { failedAttempts: 0, lockedUntilMs: 0 },
      isLocked: false,
    }),
  setBiometricEnabled: (biometricEnabled) => set({ biometricEnabled }),
  setAutoLockMs: (autoLockMs) => set({ autoLockMs }),
  setPinLockState: (pinLockState) => set({ pinLockState }),
  lockApp: () => set((state) => (state.appLockEnabled ? { isLocked: true } : state)),
  unlockApp: () =>
    set({
      isLocked: false,
      pinLockState: { failedAttempts: 0, lockedUntilMs: 0 },
    }),
  setLastBackupAt: (lastBackupAt) => set({ lastBackupAt }),
  setDailyReminderEnabled: (dailyReminderEnabled) => set({ dailyReminderEnabled }),
  setPolicyExpiryReminderEnabled: (policyExpiryReminderEnabled) =>
    set({ policyExpiryReminderEnabled }),
  setRecurringReminderEnabled: (recurringReminderEnabled) => set({ recurringReminderEnabled }),
  setReminderHour: (hour) => set({ reminderHour: Math.max(0, Math.min(23, Math.trunc(hour))) }),
  setReminderSchedule: (schedule) =>
    set((state) => ({
      reminderHour:
        schedule.reminderHour !== undefined
          ? Math.max(0, Math.min(23, Math.trunc(schedule.reminderHour)))
          : state.reminderHour,
      reminderMinute:
        schedule.reminderMinute !== undefined
          ? Math.max(0, Math.min(59, Math.trunc(schedule.reminderMinute)))
          : state.reminderMinute,
      policyLeadDays:
        schedule.policyLeadDays !== undefined
          ? Math.max(1, Math.min(90, Math.trunc(schedule.policyLeadDays)))
          : state.policyLeadDays,
      recurringLeadDays:
        schedule.recurringLeadDays !== undefined
          ? Math.max(0, Math.min(30, Math.trunc(schedule.recurringLeadDays)))
          : state.recurringLeadDays,
      alertHour:
        schedule.alertHour !== undefined
          ? Math.max(0, Math.min(23, Math.trunc(schedule.alertHour)))
          : state.alertHour,
      alertMinute:
        schedule.alertMinute !== undefined
          ? Math.max(0, Math.min(59, Math.trunc(schedule.alertMinute)))
          : state.alertMinute,
    })),
  hydrateAppState: (prefs, security) =>
    set((state) => {
      const nextAppLockEnabled = security?.appLockEnabled ?? state.appLockEnabled;
      const nextPinRecord = security?.pinRecord !== undefined ? security.pinRecord : state.pinRecord;
      const lockActive = Boolean(nextAppLockEnabled && nextPinRecord);
      return {
        themeMode: prefs?.themeMode ?? state.themeMode,
        language: prefs?.language ?? state.language,
        hideFinancialAmounts: prefs?.hideFinancialAmounts ?? state.hideFinancialAmounts,
        autoLockMs: prefs?.autoLockMs ?? state.autoLockMs,
        lastBackupAt: prefs?.lastBackupAt !== undefined ? prefs.lastBackupAt : state.lastBackupAt,
        dailyReminderEnabled: prefs?.dailyReminderEnabled ?? state.dailyReminderEnabled,
        policyExpiryReminderEnabled:
          prefs?.policyExpiryReminderEnabled ?? state.policyExpiryReminderEnabled,
        recurringReminderEnabled: prefs?.recurringReminderEnabled ?? state.recurringReminderEnabled,
        reminderHour: prefs?.reminderHour ?? state.reminderHour,
        reminderMinute: prefs?.reminderMinute ?? state.reminderMinute,
        policyLeadDays: prefs?.policyLeadDays ?? state.policyLeadDays,
        recurringLeadDays: prefs?.recurringLeadDays ?? state.recurringLeadDays,
        alertHour: prefs?.alertHour ?? state.alertHour,
        alertMinute: prefs?.alertMinute ?? state.alertMinute,
        appLockEnabled: lockActive,
        biometricEnabled: lockActive ? (security?.biometricEnabled ?? state.biometricEnabled) : false,
        pinRecord: nextPinRecord,
        pinLockState: security?.pinLockState ?? state.pinLockState,
        isLocked: lockActive,
      };
    }),
  showToast: (message, tone = 'success') => set({ toast: { message, tone } }),
  clearToast: () => set({ toast: null }),
}));
