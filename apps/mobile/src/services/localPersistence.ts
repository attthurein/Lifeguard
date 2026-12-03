import {
  DATABASE_DEK_BYTE_LENGTH,
  DATABASE_DEK_STORAGE_KEY,
} from '../security/keyManager';
import {
  decryptVaultString,
  encryptVaultString,
  generateCsprngHex,
  isEncryptedVaultEnvelope,
} from '../security/universalCrypto';
import {
  useAppStore,
  type PersistedAppPrefs,
  type PersistedSecurityConfig,
} from '../store/useAppStore';
import { useFinancialStore } from '../store/useFinancialStore';

export const STORAGE_KEYS = {
  financial: 'lifeguard.financial.v1',
  appPrefs: 'lifeguard.app.v1',
  security: 'lifeguard.security.v1',
} as const;

export interface LocalPersistenceDriver {
  readItem(key: string): Promise<string | null>;
  writeItem(key: string, value: string): Promise<void>;
  deleteItem(key: string): Promise<void>;
  readSecureItem(key: string): Promise<string | null>;
  writeSecureItem(key: string, value: string): Promise<void>;
  deleteSecureItem(key: string): Promise<void>;
}

interface WebStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getWebLocalStorage(): WebStorageLike | null {
  try {
    const g = globalThis as unknown as { localStorage?: WebStorageLike };
    if (g.localStorage && typeof g.localStorage.getItem === 'function') {
      return g.localStorage;
    }
  } catch {
    // localStorage may be blocked in restricted browser contexts
  }
  return null;
}

function createWebStorageDriver(storage: WebStorageLike): LocalPersistenceDriver {
  return {
    async readItem(key) {
      return storage.getItem(key);
    },
    async writeItem(key, value) {
      storage.setItem(key, value);
    },
    async deleteItem(key) {
      storage.removeItem(key);
    },
    async readSecureItem(key) {
      return storage.getItem(key);
    },
    async writeSecureItem(key, value) {
      storage.setItem(key, value);
    },
    async deleteSecureItem(key) {
      storage.removeItem(key);
    },
  };
}

export function createMemoryPersistenceDriver(): LocalPersistenceDriver {
  const plain = new Map<string, string>();
  const secure = new Map<string, string>();
  return {
    async readItem(key) {
      return plain.get(key) ?? null;
    },
    async writeItem(key, value) {
      plain.set(key, value);
    },
    async deleteItem(key) {
      plain.delete(key);
    },
    async readSecureItem(key) {
      return secure.get(key) ?? null;
    },
    async writeSecureItem(key, value) {
      secure.set(key, value);
    },
    async deleteSecureItem(key) {
      secure.delete(key);
    },
  };
}

function isNodeTestRuntime(): boolean {
  return (
    typeof process !== 'undefined' &&
    Boolean(process.versions?.node) &&
    typeof (globalThis as unknown as { navigator?: { product?: string } }).navigator?.product !==
      'string'
  );
}

async function createNativePersistenceDriver(): Promise<LocalPersistenceDriver | null> {
  if (isNodeTestRuntime()) {
    return null;
  }

  try {
    const FileSystem = await import('expo-file-system');
    const SecureStore = await import('expo-secure-store');
    const baseDir = FileSystem.documentDirectory;
    if (!baseDir) {
      return null;
    }

    const fileUriFor = (key: string) => `${baseDir}${key.replace(/[^a-zA-Z0-9._-]/g, '_')}.json`;

    return {
      async readItem(key) {
        const uri = fileUriFor(key);
        const info = await FileSystem.getInfoAsync(uri);
        if (!info.exists) return null;
        return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
      },
      async writeItem(key, value) {
        const uri = fileUriFor(key);
        await FileSystem.writeAsStringAsync(uri, value, { encoding: FileSystem.EncodingType.UTF8 });
      },
      async deleteItem(key) {
        const uri = fileUriFor(key);
        const info = await FileSystem.getInfoAsync(uri);
        if (info.exists) {
          await FileSystem.deleteAsync(uri, { idempotent: true });
        }
      },
      async readSecureItem(key) {
        return SecureStore.getItemAsync(key);
      },
      async writeSecureItem(key, value) {
        await SecureStore.setItemAsync(key, value);
      },
      async deleteSecureItem(key) {
        await SecureStore.deleteItemAsync(key);
      },
    };
  } catch {
    return null;
  }
}

let activeDriver: LocalPersistenceDriver | null = null;
let unsubscribers: Array<() => void> = [];
let financialSaveTimer: ReturnType<typeof setTimeout> | null = null;
let appSaveTimer: ReturnType<typeof setTimeout> | null = null;
let isHydrating = false;

async function resolveDriver(override?: LocalPersistenceDriver): Promise<LocalPersistenceDriver> {
  if (override) {
    activeDriver = override;
    return override;
  }
  if (activeDriver) {
    return activeDriver;
  }

  const webStorage = getWebLocalStorage();
  if (webStorage) {
    activeDriver = createWebStorageDriver(webStorage);
    return activeDriver;
  }

  const nativeDriver = await createNativePersistenceDriver();
  if (nativeDriver) {
    activeDriver = nativeDriver;
    return nativeDriver;
  }

  activeDriver = createMemoryPersistenceDriver();
  return activeDriver;
}

async function getOrCreateVaultDekHex(driver: LocalPersistenceDriver): Promise<string> {
  const existing = await driver.readSecureItem(DATABASE_DEK_STORAGE_KEY);
  if (existing && existing.length === DATABASE_DEK_BYTE_LENGTH * 2) {
    return existing;
  }
  const freshHex = generateCsprngHex(DATABASE_DEK_BYTE_LENGTH);
  await driver.writeSecureItem(DATABASE_DEK_STORAGE_KEY, freshHex);
  return freshHex;
}

export async function persistFinancialNow(driverOverride?: LocalPersistenceDriver): Promise<void> {
  if (isHydrating) return;
  const driver = await resolveDriver(driverOverride);
  const snapshotJson = useFinancialStore.getState().exportSnapshotJson();
  const dekHex = await getOrCreateVaultDekHex(driver);
  const encryptedEnvelope = encryptVaultString(snapshotJson, dekHex);
  await driver.writeItem(STORAGE_KEYS.financial, encryptedEnvelope);
}

export async function persistAppStateNow(driverOverride?: LocalPersistenceDriver): Promise<void> {
  if (isHydrating) return;
  const driver = await resolveDriver(driverOverride);
  const s = useAppStore.getState();

  const prefs: PersistedAppPrefs = {
    themeMode: s.themeMode,
    language: s.language,
    hideFinancialAmounts: s.hideFinancialAmounts,
    autoLockMs: s.autoLockMs,
    lastBackupAt: s.lastBackupAt,
    dailyReminderEnabled: s.dailyReminderEnabled,
    policyExpiryReminderEnabled: s.policyExpiryReminderEnabled,
    recurringReminderEnabled: s.recurringReminderEnabled,
    reminderHour: s.reminderHour,
    reminderMinute: s.reminderMinute,
    policyLeadDays: s.policyLeadDays,
    recurringLeadDays: s.recurringLeadDays,
    alertHour: s.alertHour,
    alertMinute: s.alertMinute,
  };
  await driver.writeItem(STORAGE_KEYS.appPrefs, JSON.stringify(prefs));

  const security: PersistedSecurityConfig = {
    appLockEnabled: s.appLockEnabled,
    biometricEnabled: s.biometricEnabled,
    pinRecord: s.pinRecord,
    pinLockState: s.pinLockState,
  };
  await driver.writeSecureItem(STORAGE_KEYS.security, JSON.stringify(security));
}

export async function clearPersistedFinancialData(
  driverOverride?: LocalPersistenceDriver
): Promise<void> {
  const driver = await resolveDriver(driverOverride);
  await driver.deleteItem(STORAGE_KEYS.financial);
}

export function stopPersistenceSubscriptions(): void {
  for (const unsub of unsubscribers) {
    unsub();
  }
  unsubscribers = [];
  if (financialSaveTimer) {
    clearTimeout(financialSaveTimer);
    financialSaveTimer = null;
  }
  if (appSaveTimer) {
    clearTimeout(appSaveTimer);
    appSaveTimer = null;
  }
}

export interface HydrationResult {
  restoredFinancial: boolean;
  restoredPrefs: boolean;
  restoredSecurity: boolean;
}

/**
 * Hydrates Zustand stores from local storage (Native Sandbox + Keychain/Keystore, or Web localStorage),
 * syncs i18n language if provided, and attaches debounced auto-save subscriptions.
 */
export async function initializeLocalPersistence(options?: {
  driver?: LocalPersistenceDriver;
  onLanguageRestored?: (language: 'en' | 'my') => void;
  debounceMs?: number;
}): Promise<HydrationResult> {
  stopPersistenceSubscriptions();
  const driver = await resolveDriver(options?.driver);
  const debounceMs = options?.debounceMs ?? 150;

  let restoredFinancial = false;
  let restoredPrefs = false;
  let restoredSecurity = false;

  isHydrating = true;
  try {
    const [rawPrefs, rawSecurity, rawFinancial] = await Promise.all([
      driver.readItem(STORAGE_KEYS.appPrefs).catch(() => null),
      driver.readSecureItem(STORAGE_KEYS.security).catch(() => null),
      driver.readItem(STORAGE_KEYS.financial).catch(() => null),
    ]);

    let parsedPrefs: Partial<PersistedAppPrefs> | undefined;
    if (rawPrefs) {
      try {
        parsedPrefs = JSON.parse(rawPrefs) as Partial<PersistedAppPrefs>;
        restoredPrefs = true;
      } catch {
        // ignore corrupted prefs and fall back to defaults
      }
    }

    let parsedSecurity: Partial<PersistedSecurityConfig> | undefined;
    if (rawSecurity) {
      try {
        parsedSecurity = JSON.parse(rawSecurity) as Partial<PersistedSecurityConfig>;
        restoredSecurity = true;
      } catch {
        // ignore corrupted security blob
      }
    }

    if (parsedPrefs || parsedSecurity) {
      useAppStore.getState().hydrateAppState(parsedPrefs, parsedSecurity);
      if (parsedPrefs?.language && options?.onLanguageRestored) {
        options.onLanguageRestored(parsedPrefs.language);
      }
    }

    if (rawFinancial) {
      try {
        let plainJson = rawFinancial;
        if (isEncryptedVaultEnvelope(rawFinancial)) {
          const dekHex = await getOrCreateVaultDekHex(driver);
          plainJson = decryptVaultString(rawFinancial, dekHex);
        }
        useFinancialStore.getState().importSnapshotJson(plainJson);
        restoredFinancial = true;
      } catch {
        // ignore corrupted or unreadable financial snapshot
      }
    }
  } finally {
    isHydrating = false;
  }

  const unsubFinancial = useFinancialStore.subscribe(() => {
    if (isHydrating) return;
    if (financialSaveTimer) clearTimeout(financialSaveTimer);
    financialSaveTimer = setTimeout(() => {
      void persistFinancialNow(driver);
    }, debounceMs);
  });

  const unsubApp = useAppStore.subscribe(() => {
    if (isHydrating) return;
    if (appSaveTimer) clearTimeout(appSaveTimer);
    appSaveTimer = setTimeout(() => {
      void persistAppStateNow(driver);
    }, debounceMs);
  });

  unsubscribers = [unsubFinancial, unsubApp];

  return {
    restoredFinancial,
    restoredPrefs,
    restoredSecurity,
  };
}
