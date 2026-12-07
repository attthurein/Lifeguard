import React, { useEffect, useState } from 'react';
import Constants from 'expo-constants';
import { Keyboard, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Coins,
  Database,
  Download,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FileUp,
  Fingerprint,
  Globe,
  Lock,
  Moon,
  Pencil,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Trash2,
  Upload,
  UserRound,
  Wallet,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { ExpenseType, LanguageCode, SupportedCurrencyCode, ThemeMode } from '@lifeguard/contracts';
import { DEFAULT_CURRENCIES } from '@lifeguard/database';
import { hashPinSalted, selectPinHashFn } from '../../src/components/AppLockGate';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { BrandLoadingOverlay } from '../../src/components/BrandLoader';
import { Card } from '../../src/components/Card';
import { CategoryIcon } from '../../src/components/CategoryIcon';
import { DateField } from '../../src/components/DateField';
import { FormInput } from '../../src/components/FormInput';
import { OfflineIndicator } from '../../src/components/OfflineIndicator';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { ExchangeRatesModal } from '../../src/features/profile/ExchangeRatesModal';
import { SelectDropdown } from '../../src/components/SelectDropdown';
import { GoogleDriveBackupModal } from '../../src/features/profile/GoogleDriveBackupModal';
import { isValidPinFormat, verifyPinWithThrottling } from '../../src/security/appLock';
import { BackupError } from '../../src/security/backupCrypto';
import { pickBackupFile, saveBackupFile } from '../../src/security/backupFileService';
import {
  authenticateWithBiometrics,
  getBiometricCapabilities,
} from '../../src/security/biometricAuth';
import { generateCsprngHex, PIN_KDF_ITERATIONS } from '../../src/security/universalCrypto';
import {
  exportEncryptedBackupJson,
  importEncryptedBackupJson,
} from '../../src/security/webBackupService';
import { syncLocalReminders } from '../../src/services/localNotifications';
import { clearPersistedFinancialData } from '../../src/services/localPersistence';
import {
  exportCsvReportFile,
  exportPrintablePdfReportFile,
  generateMonthlyCsvReport,
  generateMonthlyHtmlReport,
} from '../../src/services/reportExport';
import { useAppStore } from '../../src/store/useAppStore';
import { useFinancialStore } from '../../src/store/useFinancialStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  formatMonthKeyLabel,
  getCurrentMonthKey,
  getMonthDateBounds,
  isDateInRange,
  shiftMonthKey,
} from '../../src/utils/analytics';

const THEME_OPTIONS: ThemeMode[] = ['dark', 'light', 'system'];
const ISO_CURRENCY_OPTIONS = DEFAULT_CURRENCIES.map((c) => ({
  value: c.code,
  label: `${c.code} (${c.symbol})`,
  subtitle: c.name,
  searchText: `${c.code} ${c.name} ${c.symbol}`,
  iconName: 'coins',
  tintColor: '#FFB454',
  tintBg: 'rgba(255, 180, 84, 0.16)',
}));

function IconBadge({ bg, children }: { bg: string; children: React.ReactNode }) {
  return <View style={[styles.iconBox, { backgroundColor: bg }]}>{children}</View>;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { t, i18n } = useTranslation();

  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const hideAmounts = useAppStore((s) => s.hideFinancialAmounts);
  const toggleHideAmounts = useAppStore((s) => s.toggleHideFinancialAmounts);
  const appLockEnabled = useAppStore((s) => s.appLockEnabled);
  const biometricEnabled = useAppStore((s) => s.biometricEnabled);
  const autoLockMs = useAppStore((s) => s.autoLockMs);
  const pinRecord = useAppStore((s) => s.pinRecord);
  const pinLockState = useAppStore((s) => s.pinLockState);
  const setBiometricEnabled = useAppStore((s) => s.setBiometricEnabled);
  const setAutoLockMs = useAppStore((s) => s.setAutoLockMs);
  const setPinLockState = useAppStore((s) => s.setPinLockState);
  const enablePinLock = useAppStore((s) => s.enablePinLock);
  const disablePinLock = useAppStore((s) => s.disablePinLock);
  const lockApp = useAppStore((s) => s.lockApp);
  const lastBackupAt = useAppStore((s) => s.lastBackupAt);
  const setLastBackupAt = useAppStore((s) => s.setLastBackupAt);
  const dailyReminderEnabled = useAppStore((s) => s.dailyReminderEnabled);
  const setDailyReminderEnabled = useAppStore((s) => s.setDailyReminderEnabled);
  const policyExpiryReminderEnabled = useAppStore((s) => s.policyExpiryReminderEnabled);
  const setPolicyExpiryReminderEnabled = useAppStore((s) => s.setPolicyExpiryReminderEnabled);
  const recurringReminderEnabled = useAppStore((s) => s.recurringReminderEnabled);
  const setRecurringReminderEnabled = useAppStore((s) => s.setRecurringReminderEnabled);
  const reminderHour = useAppStore((s) => s.reminderHour);
  const reminderMinute = useAppStore((s) => s.reminderMinute);
  const policyLeadDays = useAppStore((s) => s.policyLeadDays);
  const recurringLeadDays = useAppStore((s) => s.recurringLeadDays);
  const alertHour = useAppStore((s) => s.alertHour);
  const alertMinute = useAppStore((s) => s.alertMinute);
  const setReminderSchedule = useAppStore((s) => s.setReminderSchedule);
  const showToast = useAppStore((s) => s.showToast);

  const displayName = useFinancialStore((s) => s.displayName);
  const countryCode = useFinancialStore((s) => s.countryCode);
  const householdName = useFinancialStore((s) => s.householdName);
  const dependentsCount = useFinancialStore((s) => s.dependentsCount);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const completeOnboarding = useFinancialStore((s) => s.completeOnboarding);
  const setCurrencyCode = useFinancialStore((s) => s.setCurrencyCode);
  const loadSampleTestData = useFinancialStore((s) => s.loadSampleTestData);
  const clearSampleTestData = useFinancialStore((s) => s.clearSampleTestData);
  const exportSnapshotJson = useFinancialStore((s) => s.exportSnapshotJson);
  const importSnapshotJson = useFinancialStore((s) => s.importSnapshotJson);
  const clearAllFinancialData = useFinancialStore((s) => s.clearAllFinancialData);
  const categories = useFinancialStore((s) => s.categories);
  const addCustomCategory = useFinancialStore((s) => s.addCustomCategory);
  const removeCustomCategory = useFinancialStore((s) => s.removeCustomCategory);
  const incomes = useFinancialStore((s) => s.incomes);
  const expenses = useFinancialStore((s) => s.expenses);
  const transfers = useFinancialStore((s) => s.transfers);
  const assets = useFinancialStore((s) => s.assets);
  const liabilities = useFinancialStore((s) => s.liabilities);
  const savingsGoals = useFinancialStore((s) => s.savingsGoals);
  const accounts = useFinancialStore((s) => s.accounts);
  const policies = useFinancialStore((s) => s.policies);
  const recurringRules = useFinancialStore((s) => s.recurringRules);
  const addCustomAccount = useFinancialStore((s) => s.addCustomAccount);
  const removeCustomAccount = useFinancialStore((s) => s.removeCustomAccount);
  const hasSampleData =
    incomes.some((i) => i.id.startsWith('sample-')) ||
    expenses.some((e) => e.id.startsWith('sample-')) ||
    transfers.some((tr) => tr.id.startsWith('sample-')) ||
    assets.some(
      (a) =>
        a.id.startsWith('sample-') ||
        (a.id === 'emergency-liquid-savings' && a.name === 'Emergency Bank Savings')
    ) ||
    liabilities.some((l) => l.id.startsWith('sample-')) ||
    savingsGoals.some((g) => g.id.startsWith('sample-')) ||
    policies.some((p) => p.id.startsWith('sample-')) ||
    recurringRules.some((r) => r.id.startsWith('sample-'));

  // Modals
  const [activeModal, setActiveModal] = useState<
    | 'none'
    | 'profile'
    | 'language'
    | 'categories'
    | 'accounts'
    | 'currency'
    | 'exchangeRates'
    | 'theme'
    | 'pin'
    | 'verifyDisablePin'
    | 'autoLock'
    | 'googleDrive'
    | 'reminders'
    | 'exportReport'
    | 'backup'
    | 'restore'
    | 'delete'
  >('none');

  // Verify PIN before disable state
  const [verifyPinInput, setVerifyPinInput] = useState('');
  const [verifyPinError, setVerifyPinError] = useState<string | null>(null);

  // Export report modal state
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf'>('pdf');
  const [exportPeriodMode, setExportPeriodMode] = useState<'month' | 'range' | 'all'>('month');
  const [exportMonthKey, setExportMonthKey] = useState<string>(() => getCurrentMonthKey());
  const [exportStartDate, setExportStartDate] = useState<string>(
    () => getMonthDateBounds(getCurrentMonthKey()).startDate
  );
  const [exportEndDate, setExportEndDate] = useState<string>(
    () => getMonthDateBounds(getCurrentMonthKey()).endDate
  );

  // Reminder schedule edit state (interactive steppers + direct editable text)
  const [editDailyHour, setEditDailyHour] = useState(20);
  const [editDailyMinute, setEditDailyMinute] = useState(0);
  const [editAlertHour, setEditAlertHour] = useState(9);
  const [editAlertMinute, setEditAlertMinute] = useState(0);
  const [editPolicyDays, setEditPolicyDays] = useState(14);
  const [editRecurringDays, setEditRecurringDays] = useState(0);
  const [dailyHourText, setDailyHourText] = useState('20');
  const [dailyMinuteText, setDailyMinuteText] = useState('00');
  const [alertHourText, setAlertHourText] = useState('09');
  const [alertMinuteText, setAlertMinuteText] = useState('00');
  const [policyDaysText, setPolicyDaysText] = useState('14');
  const [recurringDaysText, setRecurringDaysText] = useState('0');

  // Custom category & account state
  const [catTab, setCatTab] = useState<'expense' | 'income'>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [newCatExpenseType, setNewCatExpenseType] = useState<ExpenseType>('discretionary');
  const [newAccountName, setNewAccountName] = useState('');

  // Edit profile state
  const [editName, setEditName] = useState(displayName);
  const [editHousehold, setEditHousehold] = useState(householdName);
  const [editDependents, setEditDependents] = useState(String(dependentsCount));

  // PIN & Biometrics state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    void getBiometricCapabilities().then((caps) => {
      if (active) setBiometricAvailable(caps.available);
    });
    return () => {
      active = false;
    };
  }, []);

  // Backup / Restore state
  const [backupPassword, setBackupPassword] = useState('');
  const [backupConfirmPassword, setBackupConfirmPassword] = useState('');
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupLoadingLabel, setBackupLoadingLabel] = useState<string | null>(null);
  const [exportedPreview, setExportedPreview] = useState<string | null>(null);
  const [restoreFileName, setRestoreFileName] = useState<string | null>(null);
  const [restoreJsonInput, setRestoreJsonInput] = useState('');
  const [showManualJsonPaste, setShowManualJsonPaste] = useState(false);
  const [restorePassword, setRestorePassword] = useState('');
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Delete state
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const handleSelectLanguage = (next: LanguageCode) => {
    setLanguage(next);
    void i18n.changeLanguage(next);
    setActiveModal('none');
    showToast(`${t('profile.language')}: ${next === 'en' ? 'English' : 'မြန်မာ'}`, 'success');
  };

  const handleSaveProfile = () => {
    completeOnboarding({
      displayName: editName,
      countryCode,
      householdName: editHousehold,
      dependentsCount: Number.parseInt(editDependents, 10) || 0,
      currencyCode,
    });
    setActiveModal('none');
    showToast(t('common.saved'), 'success');
  };

  const handleEnablePin = async () => {
    const cleanPin = newPin.trim();
    const cleanConfirm = confirmPin.trim();
    if (!isValidPinFormat(cleanPin)) {
      setPinError(t('security.pinFormatError'));
      return;
    }
    if (cleanPin !== cleanConfirm) {
      setPinError(t('security.pinMismatchError'));
      return;
    }
    try {
      Keyboard.dismiss();
      setSavingPin(true);
      setPinError(null);
      const saltHex = generateCsprngHex(16);
      const hashHex = await hashPinSalted(cleanPin, saltHex, PIN_KDF_ITERATIONS);
      enablePinLock({ saltHex, hashHex, kdfIterations: PIN_KDF_ITERATIONS });
      setNewPin('');
      setConfirmPin('');
      setPinError(null);
      setActiveModal('none');
      showToast(t('security.pinEnabled'), 'success');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Failed to save PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleConfirmDisablePin = async () => {
    if (savingPin) return;
    Keyboard.dismiss();
    if (!pinRecord) {
      disablePinLock();
      setActiveModal('none');
      return;
    }
    try {
      setSavingPin(true);
      const res = await verifyPinWithThrottling({
        pin: verifyPinInput,
        stored: pinRecord,
        state: pinLockState,
        hashPin: selectPinHashFn(pinRecord),
      });
      setPinLockState(res.nextState);
      if (res.ok) {
        disablePinLock();
        setVerifyPinInput('');
        setVerifyPinError(null);
        setActiveModal('none');
        showToast(t('security.pinDisabled'), 'info');
        return;
      }
      if (res.remainingLockoutMs > 0) {
        setVerifyPinError(
          t('security.pinThrottled', { seconds: Math.ceil(res.remainingLockoutMs / 1000) })
        );
      } else {
        setVerifyPinError(t('security.pinIncorrect'));
      }
    } finally {
      setSavingPin(false);
    }
  };

  const autoLockLabel =
    autoLockMs === 0
      ? t('security.autoLockImmediate')
      : autoLockMs === 30_000
        ? t('security.autoLock30s')
        : autoLockMs === 300_000
          ? t('security.autoLock5m')
          : t('security.autoLock1m');

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const formatHHMM = (h: number, m: number) => `${pad2(h)}:${pad2(m)}`;

  const syncDailyTime = (h: number, m: number) => {
    const ch = Math.max(0, Math.min(23, Math.trunc(h)));
    const cm = Math.max(0, Math.min(59, Math.trunc(m)));
    setEditDailyHour(ch);
    setEditDailyMinute(cm);
    setDailyHourText(pad2(ch));
    setDailyMinuteText(pad2(cm));
  };

  const syncAlertTime = (h: number, m: number) => {
    const ch = Math.max(0, Math.min(23, Math.trunc(h)));
    const cm = Math.max(0, Math.min(59, Math.trunc(m)));
    setEditAlertHour(ch);
    setEditAlertMinute(cm);
    setAlertHourText(pad2(ch));
    setAlertMinuteText(pad2(cm));
  };

  const syncPolicyDays = (d: number) => {
    const cd = Math.max(1, Math.min(90, Math.trunc(d)));
    setEditPolicyDays(cd);
    setPolicyDaysText(String(cd));
  };

  const syncRecurringDays = (d: number) => {
    const cd = Math.max(0, Math.min(30, Math.trunc(d)));
    setEditRecurringDays(cd);
    setRecurringDaysText(String(cd));
  };

  const stepTime = (
    hour: number,
    minute: number,
    deltaMinutes: number
  ): { h: number; m: number } => {
    const total = (hour * 60 + minute + deltaMinutes + 24 * 60) % (24 * 60);
    return { h: Math.floor(total / 60), m: total % 60 };
  };

  const openReminderScheduleModal = () => {
    syncDailyTime(reminderHour, reminderMinute);
    syncAlertTime(alertHour, alertMinute);
    syncPolicyDays(policyLeadDays);
    syncRecurringDays(recurringLeadDays);
    setActiveModal('reminders');
  };

  const handleSaveReminderSchedule = async () => {
    const nextPolicyDays = Math.max(1, Math.min(90, editPolicyDays));
    const nextRecurringDays = Math.max(0, Math.min(30, editRecurringDays));

    setReminderSchedule({
      reminderHour: editDailyHour,
      reminderMinute: editDailyMinute,
      alertHour: editAlertHour,
      alertMinute: editAlertMinute,
      policyLeadDays: nextPolicyDays,
      recurringLeadDays: nextRecurringDays,
    });

    await syncLocalReminders({
      dailyReminderEnabled,
      policyExpiryReminderEnabled,
      recurringReminderEnabled,
      reminderHour: editDailyHour,
      reminderMinute: editDailyMinute,
      policyLeadDays: nextPolicyDays,
      recurringLeadDays: nextRecurringDays,
      alertHour: editAlertHour,
      alertMinute: editAlertMinute,
      policies,
      recurringRules,
    });

    setActiveModal('none');
    showToast(t('reminders.updatedToast'), 'success');
  };

  const handleUpdateReminders = async (patch: {
    daily?: boolean;
    policy?: boolean;
    recurring?: boolean;
  }) => {
    const nextDaily = patch.daily ?? dailyReminderEnabled;
    const nextPolicy = patch.policy ?? policyExpiryReminderEnabled;
    const nextRecurring = patch.recurring ?? recurringReminderEnabled;

    setDailyReminderEnabled(nextDaily);
    setPolicyExpiryReminderEnabled(nextPolicy);
    setRecurringReminderEnabled(nextRecurring);

    const res = await syncLocalReminders({
      dailyReminderEnabled: nextDaily,
      policyExpiryReminderEnabled: nextPolicy,
      recurringReminderEnabled: nextRecurring,
      reminderHour,
      reminderMinute,
      policyLeadDays,
      recurringLeadDays,
      alertHour,
      alertMinute,
      policies,
      recurringRules,
    });

    if (res.supported && !res.permissionGranted) {
      showToast(t('reminders.permissionDenied'), 'error');
    } else {
      showToast(t('reminders.updatedToast'), 'success');
    }
  };

  const handleToggleBiometric = async (next: boolean) => {
    if (!appLockEnabled) {
      showToast(t('security.biometricSubtitleNeedsPin'), 'info');
      return;
    }
    if (!next) {
      setBiometricEnabled(false);
      showToast(t('security.biometricDisabledToast'), 'info');
      return;
    }
    if (!biometricAvailable) {
      showToast(t('security.biometricSubtitleUnavailable'), 'error');
      return;
    }
    const auth = await authenticateWithBiometrics({
      promptMessage: t('security.biometricPrompt'),
      cancelLabel: t('common.cancel'),
      fallbackLabel: t('security.enterPin'),
    });
    if (auth.ok) {
      setBiometricEnabled(true);
      showToast(t('security.biometricEnabledToast'), 'success');
    } else {
      showToast(t('security.biometricFailed'), 'error');
    }
  };

  const openExportModal = (format: 'csv' | 'pdf') => {
    const cur = getCurrentMonthKey();
    const bounds = getMonthDateBounds(cur);
    setExportFormat(format);
    setExportPeriodMode('month');
    setExportMonthKey(cur);
    setExportStartDate(bounds.startDate);
    setExportEndDate(bounds.endDate);
    setActiveModal('exportReport');
  };

  const exportRangeInvalid =
    exportPeriodMode === 'range' && Boolean(exportStartDate && exportEndDate && exportStartDate > exportEndDate);

  const exportEffectiveBounds =
    exportPeriodMode === 'all'
      ? { start: null, end: null, label: t('analytics.allTime'), slug: 'all-time' }
      : exportPeriodMode === 'month'
        ? {
            start: getMonthDateBounds(exportMonthKey).startDate,
            end: getMonthDateBounds(exportMonthKey).endDate,
            label: formatMonthKeyLabel(exportMonthKey),
            slug: exportMonthKey,
          }
        : {
            start: exportStartDate || null,
            end: exportEndDate || null,
            label: `${exportStartDate || '...'} → ${exportEndDate || '...'}`,
            slug: `${exportStartDate}_to_${exportEndDate}`,
          };

  const matchingExportCount = exportRangeInvalid
    ? 0
    : incomes.filter(
        (i) =>
          i.currencyCode === currencyCode &&
          isDateInRange(i.date, exportEffectiveBounds.start, exportEffectiveBounds.end)
      ).length +
      expenses.filter(
        (e) =>
          e.currencyCode === currencyCode &&
          isDateInRange(e.date, exportEffectiveBounds.start, exportEffectiveBounds.end)
      ).length +
      (exportFormat === 'csv'
        ? transfers.filter(
            (tr) =>
              tr.currencyCode === currencyCode &&
              isDateInRange(tr.date, exportEffectiveBounds.start, exportEffectiveBounds.end)
          ).length
        : 0);

  const handleConfirmExportReport = async () => {
    if (exportRangeInvalid) return;
    const input = {
      displayName,
      householdName,
      periodLabel: exportEffectiveBounds.label,
      monthKey: exportPeriodMode === 'month' ? exportMonthKey : null,
      startDate: exportEffectiveBounds.start,
      endDate: exportEffectiveBounds.end,
      currencyCode,
      incomes,
      expenses,
      transfers,
      assets,
      liabilities,
      savingsGoals,
    };

    if (exportFormat === 'csv') {
      const csv = generateMonthlyCsvReport(input);
      await exportCsvReportFile(csv, `lifeguard-report-${exportEffectiveBounds.slug}.csv`);
    } else {
      const html = generateMonthlyHtmlReport(input);
      await exportPrintablePdfReportFile(html, `lifeguard-statement-${exportEffectiveBounds.slug}.html`);
    }
    setActiveModal('none');
    showToast(t('reports.exportSuccess'), 'success');
  };

  const handleCreateBackup = async () => {
    if (backupPassword !== backupConfirmPassword) {
      setBackupError(t('security.backupPasswordMismatch'));
      return;
    }
    try {
      setBackupError(null);
      setBackupLoadingLabel(t('security.backupAction'));
      const snapshotJson = exportSnapshotJson();
      const encryptedJson = await exportEncryptedBackupJson(snapshotJson, backupPassword);
      const stamp = new Date().toISOString().slice(0, 10);
      Keyboard.dismiss();
      await saveBackupFile(encryptedJson, `lifeguard-backup-${stamp}.lgb.json`);
      setExportedPreview(null);
      setLastBackupAt(new Date().toISOString().slice(0, 16).replace('T', ' '));
      setBackupPassword('');
      setBackupConfirmPassword('');
      setActiveModal('none');
      showToast(t('security.backupSuccess'), 'success');
    } catch (err) {
      if (err instanceof BackupError) {
        setBackupError(err.message);
      } else {
        setBackupError(
          err instanceof Error ? err.message : 'Failed to create encrypted backup.'
        );
      }
    } finally {
      setBackupLoadingLabel(null);
    }
  };

  const handlePickRestoreFile = async () => {
    setRestoreError(null);
    const picked = await pickBackupFile();
    if (!picked) return;
    setRestoreFileName(picked.name);
    setRestoreJsonInput(picked.content);
  };

  const handleRestoreBackup = async () => {
    if (!restoreJsonInput.trim()) {
      setRestoreError(t('security.restoreSelectFileFirst'));
      return;
    }
    try {
      setRestoreError(null);
      setBackupLoadingLabel(t('security.restoreAction'));
      const decryptedJson = await importEncryptedBackupJson(restoreJsonInput, restorePassword);
      importSnapshotJson(decryptedJson);
      setRestoreFileName(null);
      setRestoreJsonInput('');
      setRestorePassword('');
      setShowManualJsonPaste(false);
      setActiveModal('none');
      showToast(t('security.restoreSuccess'), 'success');
    } catch (err) {
      if (err instanceof BackupError) {
        setRestoreError(err.message);
      } else {
        setRestoreError('Invalid backup file or wrong password.');
      }
    } finally {
      setBackupLoadingLabel(null);
    }
  };

  const handleDeleteAll = () => {
    if (deleteConfirm.trim().toUpperCase() !== 'DELETE') return;
    clearAllFinancialData();
    void clearPersistedFinancialData();
    setDeleteConfirm('');
    setActiveModal('none');
    showToast(t('security.deleteSuccess'), 'info');
  };

  const themeLabel =
    themeMode === 'dark'
      ? t('profile.themeDark')
      : themeMode === 'light'
        ? t('profile.themeLight')
        : t('profile.themeSystem');

  return (
    <ScreenContainer
      header={
        <Text style={[typography.heading2, { color: colors.textPrimary }]}>
          {t('profile.title')}
        </Text>
      }
    >

      {/* CLEAN PROFILE HEADER CARD (IMAGE 1 STYLE) */}
      <Card elevated style={styles.profileHeaderCard}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <UserRound size={26} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {displayName || householdName}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {householdName} • {t('profile.dependentsLabel')}: {dependentsCount}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.editProfile')}
          onPress={() => {
            setEditName(displayName);
            setEditHousehold(householdName);
            setEditDependents(String(dependentsCount));
            setActiveModal('profile');
          }}
          style={[
            styles.editIconBtn,
            { backgroundColor: colors.secondaryBackground, borderRadius: radius.full },
          ]}
        >
          <Pencil size={17} color={colors.textSecondary} />
        </Pressable>
      </Card>

      {/* GENERAL */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('profile.sectionGeneral')}
        </Text>
        <Card style={styles.groupCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('language')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(115, 169, 255, 0.16)">
              <Globe size={18} color={colors.primary} />
            </IconBadge>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, flex: 1 }]}>
              {t('profile.language')}
            </Text>
            <View
              style={[
                styles.valuePill,
                { backgroundColor: colors.secondaryBackground, borderRadius: radius.full },
              ]}
            >
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
                {language === 'en' ? 'English' : 'မြန်မာ'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('categories')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(251, 146, 60, 0.16)">
              <Tag size={18} color="#FB923C" />
            </IconBadge>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, flex: 1 }]}>
              {t('profile.manageCategories')}
            </Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('accounts')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(96, 165, 250, 0.16)">
              <Wallet size={18} color="#60A5FA" />
            </IconBadge>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, flex: 1 }]}>
              {t('profile.manageAccounts')}
            </Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('currency')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(255, 180, 84, 0.16)">
              <Coins size={18} color={colors.warning} />
            </IconBadge>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, flex: 1 }]}>
              {t('profile.currency')}
            </Text>
            <View
              style={[
                styles.valuePill,
                { backgroundColor: colors.secondaryBackground, borderRadius: radius.full },
              ]}
            >
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>
                {currencyCode}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('exchangeRates')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(115, 169, 255, 0.16)">
              <SlidersHorizontal size={18} color={colors.primary} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('currency.exchangeRatesTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('currency.exchangeRatesSubtitle')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.listRow}>
            <IconBadge bg="rgba(56, 217, 169, 0.16)">
              <EyeOff size={18} color={colors.accent} />
            </IconBadge>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, flex: 1 }]}>
              {t('profile.hideAmountsRow')}
            </Text>
            <Switch
              value={hideAmounts}
              onValueChange={toggleHideAmounts}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>
      </View>

      {/* APPEARANCE */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('profile.sectionAppearance')}
        </Text>
        <Card style={styles.groupCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('theme')}
            style={styles.listRow}
          >
            <IconBadge bg="rgba(167, 139, 250, 0.16)">
              <Moon size={18} color="#A78BFA" />
            </IconBadge>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, flex: 1 }]}>
              {t('profile.appearance')}
            </Text>
            <View
              style={[
                styles.valuePill,
                { backgroundColor: colors.secondaryBackground, borderRadius: radius.full },
              ]}
            >
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
                {themeLabel}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>
        </Card>
      </View>

      {/* SECURITY & PRIVACY */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('profile.sectionSecurity')}
        </Text>
        <Card style={styles.groupCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (appLockEnabled) {
                lockApp();
              } else {
                setPinError(null);
                setActiveModal('pin');
              }
            }}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(115, 169, 255, 0.16)">
              <Lock size={18} color={colors.primary} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('security.appLockTitle')}
              </Text>
              <Text style={[typography.caption, { color: appLockEnabled ? colors.success : colors.textMuted }]}>
                {appLockEnabled ? t('security.pinEnabled') : t('security.pinDisabled')}
              </Text>
            </View>
            {appLockEnabled ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setVerifyPinInput('');
                  setVerifyPinError(null);
                  setActiveModal('verifyDisablePin');
                }}
                style={[
                  styles.valuePill,
                  { backgroundColor: colors.secondaryBackground, borderRadius: radius.full },
                ]}
              >
                <Text style={[typography.caption, { color: colors.warning, fontWeight: '600' }]}>
                  {t('security.disablePin')}
                </Text>
              </Pressable>
            ) : (
              <ChevronRight size={18} color={colors.textMuted} />
            )}
          </Pressable>

          <View style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <IconBadge bg="rgba(56, 217, 169, 0.16)">
              <Fingerprint size={18} color={colors.accent} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('security.biometricTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {!appLockEnabled
                  ? t('security.biometricSubtitleNeedsPin')
                  : !biometricAvailable
                    ? t('security.biometricSubtitleUnavailable')
                    : biometricEnabled
                      ? t('security.biometricSubtitleActive')
                      : t('security.biometricNote')}
              </Text>
            </View>
            <View
              style={{ opacity: !appLockEnabled || !biometricAvailable ? 0.45 : 1 }}
              pointerEvents={!appLockEnabled || !biometricAvailable ? 'none' : 'auto'}
            >
              <Switch
                value={biometricEnabled}
                onValueChange={(next) => void handleToggleBiometric(next)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('autoLock')}
            style={styles.listRow}
          >
            <IconBadge bg="rgba(167, 139, 250, 0.16)">
              <Clock size={18} color="#A78BFA" />
            </IconBadge>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, flex: 1 }]}>
              {t('security.autoLockTitle')}
            </Text>
            <View
              style={[
                styles.valuePill,
                { backgroundColor: colors.secondaryBackground, borderRadius: radius.full },
              ]}
            >
              <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
                {autoLockLabel}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>
        </Card>
      </View>

      {/* OFFLINE REMINDERS */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('reminders.sectionTitle')}
        </Text>
        <Card style={styles.groupCard}>
          <View style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <Pressable
              accessibilityRole="button"
              onPress={openReminderScheduleModal}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <IconBadge bg="rgba(115, 169, 255, 0.16)">
                <Bell size={18} color={colors.primary} />
              </IconBadge>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                  {t('reminders.dailyLogTitle')}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {t('reminders.dailyLogSubtitleCustom', {
                    time: formatHHMM(reminderHour, reminderMinute),
                  })}
                </Text>
              </View>
            </Pressable>
            <Switch
              value={dailyReminderEnabled}
              onValueChange={(val) => void handleUpdateReminders({ daily: val })}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <Pressable
              accessibilityRole="button"
              onPress={openReminderScheduleModal}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <IconBadge bg="rgba(56, 217, 169, 0.16)">
                <ShieldCheck size={18} color={colors.accent} />
              </IconBadge>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                  {t('reminders.policyExpiryTitle')}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {t('reminders.policyExpirySubtitleCustom', {
                    days: policyLeadDays,
                    time: formatHHMM(alertHour, alertMinute),
                  })}
                </Text>
              </View>
            </Pressable>
            <Switch
              value={policyExpiryReminderEnabled}
              onValueChange={(val) => void handleUpdateReminders({ policy: val })}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.listRow}>
            <Pressable
              accessibilityRole="button"
              onPress={openReminderScheduleModal}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <IconBadge bg="rgba(255, 180, 84, 0.16)">
                <Repeat size={18} color={colors.warning} />
              </IconBadge>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                  {t('reminders.recurringDueTitle')}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {recurringLeadDays === 0
                    ? t('reminders.recurringDueOnDay', {
                        time: formatHHMM(alertHour, alertMinute),
                      })
                    : t('reminders.recurringDueSubtitleCustom', {
                        days: recurringLeadDays,
                        time: formatHHMM(alertHour, alertMinute),
                      })}
                </Text>
              </View>
            </Pressable>
            <Switch
              value={recurringReminderEnabled}
              onValueChange={(val) => void handleUpdateReminders({ recurring: val })}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>
      </View>

      {/* DATA MANAGEMENT (WORKING BACKUP & RESTORE) */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('profile.sectionDataManagement')}
        </Text>
        {Platform.OS === 'web' && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 10,
              padding: spacing.md,
              borderRadius: radius.card,
              borderWidth: 1,
              borderColor: colors.warning,
              backgroundColor: 'rgba(255, 180, 84, 0.10)',
            }}
          >
            <AlertTriangle size={18} color={colors.warning} style={{ marginTop: 2 }} />
            <Text style={[typography.caption, { color: colors.textSecondary, flex: 1, lineHeight: 18 }]}>
              {t('security.webStorageNotice')}
            </Text>
          </View>
        )}
        <Card style={styles.groupCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setBackupError(null);
              setExportedPreview(null);
              setActiveModal('backup');
            }}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(115, 169, 255, 0.16)">
              <Download size={18} color={colors.primary} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('security.backupAction')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {lastBackupAt ? `${t('security.lastBackup')}: ${lastBackupAt}` : t('security.backupSubtitle')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setRestoreError(null);
              setRestoreFileName(null);
              setRestoreJsonInput('');
              setRestorePassword('');
              setShowManualJsonPaste(false);
              setActiveModal('restore');
            }}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(56, 217, 169, 0.16)">
              <Upload size={18} color={colors.success} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('security.restoreAction')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('security.restoreSubtitle')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => openExportModal('csv')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(56, 217, 169, 0.16)">
              <FileSpreadsheet size={18} color={colors.accent} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('reports.exportCsvTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('reports.exportCsvSubtitle')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => openExportModal('pdf')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(167, 139, 250, 0.16)">
              <FileText size={18} color="#A78BFA" />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('reports.exportPdfTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('reports.exportPdfSubtitle')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setActiveModal('googleDrive')}
            style={styles.listRow}
          >
            <IconBadge bg="rgba(96, 165, 250, 0.16)">
              <Cloud size={18} color="#60A5FA" />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
                {t('security.googleDriveTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('security.googleDriveSubtitle')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>
        </Card>
      </View>

      {/* DANGER ZONE */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.critical, fontWeight: '700' }]}>
          {t('profile.dangerZone')}
        </Text>
        <Card style={[styles.groupCard, { borderColor: colors.critical }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setDeleteConfirm('');
              setActiveModal('delete');
            }}
            style={styles.listRow}
          >
            <IconBadge bg="rgba(255, 100, 124, 0.16)">
              <AlertTriangle size={18} color={colors.critical} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.critical, fontWeight: '600' }]}>
                {t('security.deleteTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('security.deleteWarning')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.critical} />
          </Pressable>
        </Card>
      </View>

      {/* SUBTLE PREVIEW / SETUP TOOLS */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('profile.sectionDeveloper')}
        </Text>
        <Card style={styles.groupCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/help')}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}
          >
            <IconBadge bg="rgba(56, 217, 169, 0.16)">
              <BookOpen size={18} color={colors.accent} />
            </IconBadge>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '600' }]}>
                {t('manual.title')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('manual.rowSubtitle')}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              loadSampleTestData();
              showToast(t('profile.sampleDataLoaded'), 'success');
            }}
            style={[
              styles.listRow,
              hasSampleData && { borderBottomWidth: 1, borderBottomColor: colors.border },
            ]}
          >
            <IconBadge bg="rgba(129, 148, 178, 0.16)">
              <Database size={18} color={colors.textSecondary} />
            </IconBadge>
            <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
              {t('profile.loadSampleData')}
            </Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          {hasSampleData && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                clearSampleTestData();
                showToast(t('profile.sampleDataCleared'), 'info');
              }}
              style={styles.listRow}
            >
              <IconBadge bg="rgba(255, 180, 84, 0.16)">
                <Trash2 size={18} color={colors.warning} />
              </IconBadge>
              <Text style={[typography.body, { color: colors.warning, fontWeight: '600', flex: 1 }]}>
                {t('profile.clearSampleData')}
              </Text>
              <ChevronRight size={18} color={colors.warning} />
            </Pressable>
          )}
        </Card>
      </View>

      <OfflineIndicator />

      <Text
        style={[
          typography.caption,
          { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xs },
        ]}
      >
        {`Lifeguard Finance v${Constants.expoConfig?.version ?? '0.2.0'} (Build ${
          Platform.OS === 'ios'
            ? (Constants.expoConfig?.ios?.buildNumber ?? '2')
            : (Constants.expoConfig?.android?.versionCode ?? 2)
        })`}
      </Text>

      {/* EDIT PROFILE MODAL */}
      <BottomSheetModal
        visible={activeModal === 'profile'}
        title={t('profile.editProfile')}
        onClose={() => setActiveModal('none')}
      >
        <FormInput
          label={t('onboarding.displayName')}
          value={editName}
          onChangeText={setEditName}
        />
        <FormInput
          label={t('onboarding.householdName')}
          value={editHousehold}
          onChangeText={setEditHousehold}
        />
        <FormInput
          label={t('onboarding.dependents')}
          value={editDependents}
          onChangeText={setEditDependents}
          keyboardType="number-pad"
        />
        <PrimaryButton label={t('common.save')} onPress={handleSaveProfile} />
      </BottomSheetModal>

      {/* MANAGE CATEGORIES MODAL */}
      <BottomSheetModal
        visible={activeModal === 'categories'}
        title={t('profile.manageCategories')}
        onClose={() => setActiveModal('none')}
      >
        <View style={[styles.rowWrap, { gap: spacing.xs }]}>
          {(['expense', 'income'] as const).map((kind) => {
            const active = catTab === kind;
            return (
              <Pressable
                key={kind}
                onPress={() => setCatTab(kind)}
                style={[
                  styles.choicePill,
                  {
                    minHeight: 40,
                    borderRadius: radius.button,
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {kind === 'expense' ? t('activity.expenseLabel') : t('activity.incomeLabel')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FormInput
          label={t('categories.newName')}
          value={newCatName}
          onChangeText={setNewCatName}
        />

        {catTab === 'expense' && (
          <View style={[styles.rowWrap, { gap: spacing.xs }]}>
            {(['essential', 'discretionary'] as const).map((et) => {
              const active = newCatExpenseType === et;
              return (
                <Pressable
                  key={et}
                  onPress={() => setNewCatExpenseType(et)}
                  style={[
                    styles.choicePill,
                    {
                      minHeight: 38,
                      borderRadius: radius.button,
                      backgroundColor: active ? colors.surfaceElevated : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: active ? colors.accent : colors.textSecondary, fontWeight: '600' },
                    ]}
                  >
                    {t(`common.${et}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <PrimaryButton
          label={t('categories.addCustom')}
          disabled={!newCatName.trim()}
          onPress={() => {
            if (!newCatName.trim()) return;
            addCustomCategory({
              label: newCatName.trim(),
              kind: catTab,
              defaultExpenseType: catTab === 'expense' ? newCatExpenseType : undefined,
            });
            setNewCatName('');
            showToast(t('common.saved'), 'success');
          }}
        />

        <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
          {categories
            .filter((c) => c.kind === catTab)
            .map((cat) => (
              <View
                key={cat.id}
                style={[
                  styles.listRow,
                  {
                    backgroundColor: colors.surface,
                    borderRadius: radius.input,
                    paddingVertical: 10,
                  },
                ]}
              >
                <IconBadge bg={cat.tintBg}>
                  <CategoryIcon name={cat.iconName} color={cat.tintColor} size={16} />
                </IconBadge>
                <Text style={[typography.body, { color: colors.textPrimary, flex: 1 }]}>
                  {cat.label ? cat.label : t(`categories.${cat.key}`, { defaultValue: cat.key })}
                </Text>
                {!cat.isSystem && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      removeCustomCategory(cat.id);
                      showToast(t('common.deleted'), 'info');
                    }}
                    style={{ padding: 6 }}
                  >
                    <Trash2 size={16} color={colors.textMuted} />
                  </Pressable>
                )}
              </View>
            ))}
        </View>
      </BottomSheetModal>

      {/* MANAGE ACCOUNTS / WALLETS MODAL */}
      <BottomSheetModal
        visible={activeModal === 'accounts'}
        title={t('profile.manageAccounts')}
        onClose={() => setActiveModal('none')}
      >
        <FormInput
          label={t('accounts.newName')}
          value={newAccountName}
          onChangeText={setNewAccountName}
        />
        <PrimaryButton
          label={t('accounts.addCustom')}
          disabled={!newAccountName.trim()}
          onPress={() => {
            if (!newAccountName.trim()) return;
            addCustomAccount(newAccountName.trim());
            setNewAccountName('');
            showToast(t('common.saved'), 'success');
          }}
        />
        <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
          {accounts.map((acc) => (
            <View
              key={acc.id}
              style={[
                styles.listRow,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.input,
                  paddingVertical: 10,
                },
              ]}
            >
              <IconBadge bg={acc.tintBg}>
                <CategoryIcon name={acc.iconName} color={acc.tintColor} size={16} />
              </IconBadge>
              <Text style={[typography.body, { color: colors.textPrimary, flex: 1 }]}>
                {acc.label ? acc.label : t(`accounts.${acc.key}`, { defaultValue: acc.key })}
              </Text>
              {!acc.isSystem && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    removeCustomAccount(acc.id);
                    showToast(t('common.deleted'), 'info');
                  }}
                  style={{ padding: 6 }}
                >
                  <Trash2 size={16} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      </BottomSheetModal>

      {/* LANGUAGE PICKER MODAL */}
      <BottomSheetModal
        visible={activeModal === 'language'}
        title={t('profile.language')}
        onClose={() => setActiveModal('none')}
      >
        <View style={{ gap: spacing.sm }}>
          {(
            [
              { code: 'en', title: 'English', subtitle: 'English (US)' },
              { code: 'my', title: 'မြန်မာ', subtitle: 'Myanmar (Unicode)' },
            ] as const
          ).map((item) => {
            const active = language === item.code;
            return (
              <Pressable
                key={item.code}
                accessibilityRole="button"
                onPress={() => handleSelectLanguage(item.code)}
                style={[
                  styles.listRow,
                  {
                    backgroundColor: active ? colors.surfaceElevated : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: 1,
                    borderRadius: radius.button,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      typography.bodyLarge,
                      { color: colors.textPrimary, fontWeight: active ? '700' : '500' },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {item.subtitle}
                  </Text>
                </View>
                {active && <CheckCircle2 size={20} color={colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </BottomSheetModal>

      {/* ISO 4217 SEARCHABLE CURRENCY MODAL */}
      <BottomSheetModal
        visible={activeModal === 'currency'}
        title={t('profile.currency')}
        onClose={() => setActiveModal('none')}
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('profile.currencySwitchHint')}
        </Text>
        <SelectDropdown
          value={currencyCode}
          options={ISO_CURRENCY_OPTIONS.map((opt) => {
            const count =
              incomes.filter((i) => i.currencyCode === opt.value).length +
              expenses.filter((e) => e.currencyCode === opt.value).length +
              assets.filter((a) => a.currencyCode === opt.value).length +
              liabilities.filter((l) => l.currencyCode === opt.value).length;
            return count > 0
              ? { ...opt, subtitle: `${opt.subtitle ?? ''} • ${count}` }
              : opt;
          })}
          isOpen
          inline
          hideTrigger
          searchable
          searchPlaceholder={t('profile.searchCurrency')}
          onChange={(code) => {
            setCurrencyCode(code as SupportedCurrencyCode);
            setActiveModal('none');
            showToast(`${t('profile.currency')}: ${code}`, 'success');
          }}
        />
      </BottomSheetModal>

      <ExchangeRatesModal
        visible={activeModal === 'exchangeRates'}
        onClose={() => setActiveModal('none')}
      />

      {/* THEME MODAL */}
      <BottomSheetModal
        visible={activeModal === 'theme'}
        title={t('profile.appearance')}
        onClose={() => setActiveModal('none')}
      >
        <View style={[styles.rowWrap, { gap: spacing.sm }]}>
          {THEME_OPTIONS.map((mode) => {
            const active = themeMode === mode;
            const key =
              mode === 'dark'
                ? 'profile.themeDark'
                : mode === 'light'
                  ? 'profile.themeLight'
                  : 'profile.themeSystem';
            return (
              <Pressable
                key={mode}
                onPress={() => {
                  setThemeMode(mode);
                  setActiveModal('none');
                }}
                style={[
                  styles.choicePill,
                  {
                    minHeight: layout.minTouchTarget,
                    borderRadius: radius.button,
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {t(key)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheetModal>

      {/* REMINDER SCHEDULE MODAL */}
      <BottomSheetModal
        visible={activeModal === 'reminders'}
        title={t('reminders.configureSchedule')}
        onClose={() => setActiveModal('none')}
      >
        {/* 1. DAILY REMINDER TIME */}
        <View
          style={[
            styles.scheduleBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
            {t('reminders.dailyLogTitle')}
          </Text>
          <View style={styles.stepperRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const next = stepTime(editDailyHour, editDailyMinute, -15);
                syncDailyTime(next.h, next.m);
              }}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>−</Text>
            </Pressable>
            <View style={styles.inlineEditGroup}>
              <TextInput
                value={dailyHourText}
                onChangeText={(txt) => {
                  const digits = txt.replace(/[^0-9]/g, '').slice(0, 2);
                  setDailyHourText(digits);
                  const n = Number.parseInt(digits, 10);
                  if (!Number.isNaN(n)) setEditDailyHour(Math.max(0, Math.min(23, n)));
                }}
                onBlur={() => syncDailyTime(editDailyHour, editDailyMinute)}
                selectTextOnFocus
                keyboardType="number-pad"
                maxLength={2}
                style={[
                  styles.inlineTimeInput,
                  typography.heading2,
                  {
                    color: colors.primary,
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    outlineStyle: 'none',
                  } as never,
                ]}
              />
              <Text style={[typography.heading2, { color: colors.primary, fontWeight: '700' }]}>
                :
              </Text>
              <TextInput
                value={dailyMinuteText}
                onChangeText={(txt) => {
                  const digits = txt.replace(/[^0-9]/g, '').slice(0, 2);
                  setDailyMinuteText(digits);
                  const n = Number.parseInt(digits, 10);
                  if (!Number.isNaN(n)) setEditDailyMinute(Math.max(0, Math.min(59, n)));
                }}
                onBlur={() => syncDailyTime(editDailyHour, editDailyMinute)}
                selectTextOnFocus
                keyboardType="number-pad"
                maxLength={2}
                style={[
                  styles.inlineTimeInput,
                  typography.heading2,
                  {
                    color: colors.primary,
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    outlineStyle: 'none',
                  } as never,
                ]}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const next = stepTime(editDailyHour, editDailyMinute, 15);
                syncDailyTime(next.h, next.m);
              }}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>+</Text>
            </Pressable>
          </View>
          <View style={styles.preset4Row}>
            {(
              [
                { h: 8, m: 0 },
                { h: 12, m: 0 },
                { h: 18, m: 0 },
                { h: 20, m: 0 },
              ] as const
            ).map((p) => {
              const active = editDailyHour === p.h && editDailyMinute === p.m;
              return (
                <Pressable
                  key={`${p.h}:${p.m}`}
                  onPress={() => syncDailyTime(p.h, p.m)}
                  style={[
                    styles.preset4Pill,
                    {
                      borderRadius: radius.input,
                      backgroundColor: active ? colors.primary : colors.secondaryBackground,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.caption,
                      { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                    ]}
                  >
                    {formatHHMM(p.h, p.m)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 2. INSURANCE RENEWAL LEAD DAYS */}
        <View
          style={[
            styles.scheduleBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
            {t('reminders.policyLeadDaysLabel')}
          </Text>
          <View style={styles.stepperRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => syncPolicyDays(editPolicyDays - 1)}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>−</Text>
            </Pressable>
            <View style={styles.inlineEditGroup}>
              <TextInput
                value={policyDaysText}
                onChangeText={(txt) => {
                  const digits = txt.replace(/[^0-9]/g, '').slice(0, 2);
                  setPolicyDaysText(digits);
                  const n = Number.parseInt(digits, 10);
                  if (!Number.isNaN(n)) setEditPolicyDays(Math.max(1, Math.min(90, n)));
                }}
                onBlur={() => syncPolicyDays(editPolicyDays)}
                selectTextOnFocus
                keyboardType="number-pad"
                maxLength={2}
                style={[
                  styles.inlineTimeInput,
                  typography.heading3,
                  {
                    color: colors.accent,
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    outlineStyle: 'none',
                  } as never,
                ]}
              />
              <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
                {t('reminders.daysBefore', { days: editPolicyDays }).replace(
                  String(editPolicyDays),
                  ''
                ).trim()}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => syncPolicyDays(editPolicyDays + 1)}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>+</Text>
            </Pressable>
          </View>
          <View style={styles.preset4Row}>
            {([7, 14, 30, 60] as const).map((d) => {
              const active = editPolicyDays === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => syncPolicyDays(d)}
                  style={[
                    styles.preset4Pill,
                    {
                      borderRadius: radius.input,
                      backgroundColor: active ? colors.primary : colors.secondaryBackground,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.caption,
                      { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                    ]}
                  >
                    {d}d
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 3. RECURRING BILL LEAD DAYS */}
        <View
          style={[
            styles.scheduleBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
            {t('reminders.recurringDueTitle')}
          </Text>
          <View style={styles.stepperRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => syncRecurringDays(editRecurringDays - 1)}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>−</Text>
            </Pressable>
            <View style={styles.inlineEditGroup}>
              <TextInput
                value={recurringDaysText}
                onChangeText={(txt) => {
                  const digits = txt.replace(/[^0-9]/g, '').slice(0, 2);
                  setRecurringDaysText(digits);
                  const n = Number.parseInt(digits, 10);
                  if (!Number.isNaN(n)) setEditRecurringDays(Math.max(0, Math.min(30, n)));
                }}
                onBlur={() => syncRecurringDays(editRecurringDays)}
                selectTextOnFocus
                keyboardType="number-pad"
                maxLength={2}
                style={[
                  styles.inlineTimeInput,
                  typography.heading3,
                  {
                    color: colors.warning,
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    outlineStyle: 'none',
                  } as never,
                ]}
              />
              <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
                {editRecurringDays === 0
                  ? t('reminders.onDueDate')
                  : t('reminders.daysBefore', { days: editRecurringDays })
                      .replace(String(editRecurringDays), '')
                      .trim()}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => syncRecurringDays(editRecurringDays + 1)}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>+</Text>
            </Pressable>
          </View>
          <View style={styles.preset4Row}>
            {([0, 1, 3, 7] as const).map((d) => {
              const active = editRecurringDays === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => syncRecurringDays(d)}
                  style={[
                    styles.preset4Pill,
                    {
                      borderRadius: radius.input,
                      backgroundColor: active ? colors.primary : colors.secondaryBackground,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.caption,
                      { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                    ]}
                  >
                    {d === 0 ? t('reminders.onDueDate') : `${d}d`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 4. ALERT TIME FOR INSURANCE & BILLS */}
        <View
          style={[
            styles.scheduleBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
            {t('reminders.alertTimeLabel')}
          </Text>
          <View style={styles.stepperRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const next = stepTime(editAlertHour, editAlertMinute, -15);
                syncAlertTime(next.h, next.m);
              }}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>−</Text>
            </Pressable>
            <View style={styles.inlineEditGroup}>
              <TextInput
                value={alertHourText}
                onChangeText={(txt) => {
                  const digits = txt.replace(/[^0-9]/g, '').slice(0, 2);
                  setAlertHourText(digits);
                  const n = Number.parseInt(digits, 10);
                  if (!Number.isNaN(n)) setEditAlertHour(Math.max(0, Math.min(23, n)));
                }}
                onBlur={() => syncAlertTime(editAlertHour, editAlertMinute)}
                selectTextOnFocus
                keyboardType="number-pad"
                maxLength={2}
                style={[
                  styles.inlineTimeInput,
                  typography.heading2,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    outlineStyle: 'none',
                  } as never,
                ]}
              />
              <Text style={[typography.heading2, { color: colors.textPrimary, fontWeight: '700' }]}>
                :
              </Text>
              <TextInput
                value={alertMinuteText}
                onChangeText={(txt) => {
                  const digits = txt.replace(/[^0-9]/g, '').slice(0, 2);
                  setAlertMinuteText(digits);
                  const n = Number.parseInt(digits, 10);
                  if (!Number.isNaN(n)) setEditAlertMinute(Math.max(0, Math.min(59, n)));
                }}
                onBlur={() => syncAlertTime(editAlertHour, editAlertMinute)}
                selectTextOnFocus
                keyboardType="number-pad"
                maxLength={2}
                style={[
                  styles.inlineTimeInput,
                  typography.heading2,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    outlineStyle: 'none',
                  } as never,
                ]}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const next = stepTime(editAlertHour, editAlertMinute, 15);
                syncAlertTime(next.h, next.m);
              }}
              style={[
                styles.stepperBtn,
                {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>+</Text>
            </Pressable>
          </View>
          <View style={styles.preset4Row}>
            {(
              [
                { h: 8, m: 0 },
                { h: 9, m: 0 },
                { h: 12, m: 0 },
                { h: 18, m: 0 },
              ] as const
            ).map((p) => {
              const active = editAlertHour === p.h && editAlertMinute === p.m;
              return (
                <Pressable
                  key={`alert-${p.h}:${p.m}`}
                  onPress={() => syncAlertTime(p.h, p.m)}
                  style={[
                    styles.preset4Pill,
                    {
                      borderRadius: radius.input,
                      backgroundColor: active ? colors.primary : colors.secondaryBackground,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.caption,
                      { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                    ]}
                  >
                    {formatHHMM(p.h, p.m)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.rowWrap, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={() => setActiveModal('none')}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label={t('common.save')}
            onPress={() => void handleSaveReminderSchedule()}
            style={{ flex: 1 }}
          />
        </View>
      </BottomSheetModal>

      {/* EXPORT CSV / PDF PERIOD MODAL */}
      <BottomSheetModal
        visible={activeModal === 'exportReport'}
        title={
          exportFormat === 'csv'
            ? t('reports.exportModalTitleCsv')
            : t('reports.exportModalTitlePdf')
        }
        onClose={() => setActiveModal('none')}
      >
        <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
          {t('reports.exportPeriodLabel')}
        </Text>
        <View style={styles.preset4Row}>
          {(
            [
              { key: 'month', label: t('analytics.filterModeMonth') },
              { key: 'range', label: t('analytics.filterModeRange') },
              { key: 'all', label: t('analytics.allTime') },
            ] as const
          ).map((item) => {
            const active = exportPeriodMode === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                onPress={() => setExportPeriodMode(item.key)}
                style={[
                  styles.preset4Pill,
                  {
                    minHeight: 40,
                    borderRadius: radius.input,
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    typography.caption,
                    { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {exportPeriodMode === 'month' && (
          <View
            style={[
              styles.scheduleBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.card,
              },
            ]}
          >
            <View style={styles.stepperRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setExportMonthKey((m) => shiftMonthKey(m, -1))}
                style={[
                  styles.stepperBtn,
                  {
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                  },
                ]}
              >
                <ChevronLeft size={18} color={colors.textPrimary} />
              </Pressable>
              <Text style={[typography.heading3, { color: colors.textPrimary, fontWeight: '700' }]}>
                {formatMonthKeyLabel(exportMonthKey)}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setExportMonthKey((m) => shiftMonthKey(m, 1))}
                style={[
                  styles.stepperBtn,
                  {
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                  },
                ]}
              >
                <ChevronRight size={18} color={colors.textPrimary} />
              </Pressable>
            </View>
          </View>
        )}

        {exportPeriodMode === 'range' && (
          <View style={{ gap: spacing.xs }}>
            <View style={[styles.preset4Row, { gap: spacing.sm }]}>
              <View style={{ flex: 1 }}>
                <DateField
                  label={t('analytics.startDate')}
                  value={exportStartDate}
                  onChange={setExportStartDate}
                  pickerOnly
                />
              </View>
              <View style={{ flex: 1 }}>
                <DateField
                  label={t('analytics.endDate')}
                  value={exportEndDate}
                  onChange={setExportEndDate}
                  pickerOnly
                />
              </View>
            </View>
            {exportRangeInvalid && (
              <Text style={[typography.caption, { color: colors.critical }]}>
                {t('analytics.invalidDateRange')}
              </Text>
            )}
          </View>
        )}

        <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
          {t('reports.matchingRecords', { count: matchingExportCount })}
        </Text>

        <View style={[styles.rowWrap, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={() => setActiveModal('none')}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label={t('reports.exportNow')}
            disabled={exportRangeInvalid}
            onPress={() => void handleConfirmExportReport()}
            style={{ flex: 1 }}
          />
        </View>
      </BottomSheetModal>

      {/* SET PIN MODAL */}
      <BottomSheetModal
        visible={activeModal === 'pin'}
        title={t('security.enablePin')}
        onClose={() => {
          setNewPin('');
          setConfirmPin('');
          setPinError(null);
          setActiveModal('none');
        }}
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('security.biometricNote')}
        </Text>
        <FormInput
          label={t('security.setPinLabel')}
          value={newPin}
          onChangeText={(val) => {
            setNewPin(val.replace(/[^0-9]/g, '').slice(0, 8));
            if (pinError) setPinError(null);
          }}
          keyboardType="number-pad"
          secureTextEntry
        />
        <FormInput
          label={t('security.confirmPinLabel')}
          value={confirmPin}
          onChangeText={(val) => {
            setConfirmPin(val.replace(/[^0-9]/g, '').slice(0, 8));
            if (pinError) setPinError(null);
          }}
          keyboardType="number-pad"
          secureTextEntry
          error={pinError}
        />
        <PrimaryButton
          label={savingPin ? t('common.loading') : t('common.save')}
          disabled={savingPin}
          onPress={() => void handleEnablePin()}
        />
      </BottomSheetModal>

      {/* VERIFY CURRENT PIN BEFORE DISABLING */}
      <BottomSheetModal
        visible={activeModal === 'verifyDisablePin'}
        title={t('security.verifyPinTitle')}
        onClose={() => setActiveModal('none')}
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('security.verifyPinSubtitle')}
        </Text>
        <FormInput
          label={t('security.currentPinLabel')}
          value={verifyPinInput}
          onChangeText={setVerifyPinInput}
          keyboardType="number-pad"
          secureTextEntry
          error={verifyPinError}
        />
        <View style={[styles.rowWrap, { gap: spacing.sm }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={() => setActiveModal('none')}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label={savingPin ? t('common.loading') : t('security.disablePin')}
            disabled={savingPin}
            onPress={() => void handleConfirmDisablePin()}
            style={{ flex: 1 }}
          />
        </View>
      </BottomSheetModal>

      {/* AUTO-LOCK TIMEOUT MODAL */}
      <BottomSheetModal
        visible={activeModal === 'autoLock'}
        title={t('security.autoLockTitle')}
        onClose={() => setActiveModal('none')}
      >
        <View style={{ gap: spacing.sm }}>
          {(
            [
              { ms: 0, label: t('security.autoLockImmediate') },
              { ms: 30_000, label: t('security.autoLock30s') },
              { ms: 60_000, label: t('security.autoLock1m') },
              { ms: 300_000, label: t('security.autoLock5m') },
            ] as const
          ).map((opt) => {
            const active = autoLockMs === opt.ms;
            return (
              <Pressable
                key={opt.ms}
                accessibilityRole="button"
                onPress={() => {
                  setAutoLockMs(opt.ms);
                  setActiveModal('none');
                  showToast(`${t('security.autoLockTitle')}: ${opt.label}`, 'success');
                }}
                style={[
                  styles.listRow,
                  {
                    backgroundColor: active ? colors.surfaceElevated : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: 1,
                    borderRadius: radius.button,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.bodyLarge,
                    { color: colors.textPrimary, flex: 1, fontWeight: active ? '700' : '500' },
                  ]}
                >
                  {opt.label}
                </Text>
                {active && <CheckCircle2 size={20} color={colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </BottomSheetModal>

      {/* GOOGLE DRIVE ZERO-KNOWLEDGE BACKUP MODAL */}
      <GoogleDriveBackupModal
        visible={activeModal === 'googleDrive'}
        onClose={() => setActiveModal('none')}
        onOpenLocalBackup={() => {
          setBackupError(null);
          setExportedPreview(null);
          setActiveModal('backup');
        }}
      />

      {/* ENCRYPTED BACKUP EXPORT MODAL */}
      <BottomSheetModal
        visible={activeModal === 'backup'}
        title={t('security.backupAction')}
        onClose={() => {
          setBackupPassword('');
          setBackupConfirmPassword('');
          setBackupError(null);
          setActiveModal('none');
        }}
      >
        <Text style={[typography.caption, { color: colors.warning }]}>
          {t('security.backupWarning')}
        </Text>
        <FormInput
          label={t('security.backupPasswordLabel')}
          value={backupPassword}
          onChangeText={(val) => {
            setBackupPassword(val);
            if (backupError) setBackupError(null);
          }}
          secureTextEntry
        />
        <FormInput
          label={t('security.backupConfirmPasswordLabel')}
          value={backupConfirmPassword}
          onChangeText={(val) => {
            setBackupConfirmPassword(val);
            if (backupError) setBackupError(null);
          }}
          secureTextEntry
          error={backupError}
        />
        <PrimaryButton
          label={t('security.backupAction')}
          onPress={() => void handleCreateBackup()}
        />
        {exportedPreview ? (
          <TextInput
            value={exportedPreview}
            editable={false}
            multiline
            style={[
              typography.caption,
              {
                maxHeight: 120,
                backgroundColor: colors.surface,
                color: colors.textSecondary,
                borderRadius: radius.input,
                padding: spacing.sm,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
          />
        ) : null}
      </BottomSheetModal>

      {/* ENCRYPTED BACKUP RESTORE MODAL (FILE PICKER + OPTIONAL PASTE FALLBACK) */}
      <BottomSheetModal
        visible={activeModal === 'restore'}
        title={t('security.restoreAction')}
        onClose={() => setActiveModal('none')}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => void handlePickRestoreFile()}
          style={[
            styles.fileDropBox,
            {
              backgroundColor: colors.surface,
              borderColor: restoreFileName ? colors.success : colors.primary,
              borderRadius: radius.card,
              padding: spacing.md,
            },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: restoreFileName
                  ? 'rgba(56, 217, 169, 0.16)'
                  : 'rgba(115, 169, 255, 0.16)',
              },
            ]}
          >
            {restoreFileName ? (
              <CheckCircle2 size={20} color={colors.success} />
            ) : (
              <FileUp size={20} color={colors.primary} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '600' }]}>
              {restoreFileName ? restoreFileName : t('security.chooseBackupFile')}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {restoreFileName ? t('security.changeBackupFile') : t('security.chooseBackupFileHint')}
            </Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => setShowManualJsonPaste((prev) => !prev)}
        >
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '600' }]}>
            {showManualJsonPaste ? t('security.hideManualPaste') : t('security.orPasteJson')}
          </Text>
        </Pressable>

        {showManualJsonPaste && (
          <TextInput
            value={restoreJsonInput}
            onChangeText={(txt) => {
              setRestoreJsonInput(txt);
              setRestoreFileName(null);
            }}
            multiline
            placeholder='{"manifest": ...}'
            placeholderTextColor={colors.textMuted}
            style={[
              typography.caption,
              {
                minHeight: 100,
                maxHeight: 140,
                backgroundColor: colors.surfaceElevated,
                color: colors.textPrimary,
                borderRadius: radius.input,
                padding: spacing.md,
                borderWidth: 1,
                borderColor: colors.border,
                textAlignVertical: 'top',
              },
            ]}
          />
        )}

        <FormInput
          label={t('security.backupPasswordLabel')}
          value={restorePassword}
          onChangeText={setRestorePassword}
          secureTextEntry
          error={restoreError}
        />
        <PrimaryButton
          label={t('security.restoreAction')}
          disabled={!restoreJsonInput.trim() || !restorePassword.trim()}
          onPress={() => void handleRestoreBackup()}
        />
      </BottomSheetModal>

      {/* DELETE ALL CONFIRMATION MODAL */}
      <BottomSheetModal
        visible={activeModal === 'delete'}
        title={t('security.deleteTitle')}
        onClose={() => setActiveModal('none')}
      >
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {t('security.deleteWarning')}
        </Text>
        <FormInput
          label={t('security.deleteConfirmHint')}
          value={deleteConfirm}
          onChangeText={setDeleteConfirm}
          placeholder="DELETE"
        />
        <PrimaryButton
          label={t('security.deleteButton')}
          disabled={deleteConfirm.trim().toUpperCase() !== 'DELETE'}
          onPress={handleDeleteAll}
          style={{
            backgroundColor: colors.critical,
            borderColor: colors.critical,
          }}
        />
      </BottomSheetModal>

      <BrandLoadingOverlay
        visible={Boolean(backupLoadingLabel)}
        label={backupLoadingLabel ?? undefined}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valuePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  choicePill: {
    flex: 1,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  fileDropBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  scheduleBox: {
    padding: 12,
    borderWidth: 1,
    gap: 10,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepperBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  inlineEditGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineTimeInput: {
    width: 52,
    height: 42,
    borderWidth: 1,
    textAlign: 'center',
    fontWeight: '700',
    paddingVertical: 0,
  },
  preset4Row: {
    flexDirection: 'row',
    gap: 6,
  },
  preset4Pill: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 4,
  },
});
