const TEMP_EXPORT_PATTERNS = [
  /^lifeguard-report-.*\.csv$/i,
  /^lifeguard-statement-.*\.html$/i,
  /^lifeguard-backup-.*\.lgb\.json$/i,
] as const;

export interface TempCacheCleanerAdapter {
  listCacheFiles(): Promise<string[]>;
  deleteCacheFile(filename: string): Promise<void>;
}

export function isTempExportFilename(filename: string): boolean {
  return TEMP_EXPORT_PATTERNS.some((re) => re.test(filename));
}

function isWebOrNodeRuntime(): boolean {
  const g = globalThis as unknown as {
    document?: unknown;
    window?: unknown;
    navigator?: { product?: string };
  };
  if (g.document && g.window) return true;
  if (
    typeof process !== 'undefined' &&
    Boolean(process.versions?.node) &&
    g.navigator?.product !== 'ReactNative'
  ) {
    return true;
  }
  return false;
}

async function resolveDefaultCleanerAdapter(): Promise<TempCacheCleanerAdapter | null> {
  if (isWebOrNodeRuntime()) return null;
  try {
    const FileSystem = await import('expo-file-system');
    const cacheDir = FileSystem.cacheDirectory;
    if (!cacheDir) return null;
    return {
      async listCacheFiles() {
        return FileSystem.readDirectoryAsync(cacheDir);
      },
      async deleteCacheFile(filename) {
        await FileSystem.deleteAsync(`${cacheDir}${filename}`, { idempotent: true });
      },
    };
  } catch {
    return null;
  }
}

/**
 * Deletes stale temporary CSV, HTML/PDF, and backup files from the device cache directory
 * so exported financial files do not linger after sharing.
 */
export async function cleanupTempExportFiles(
  adapterOverride?: TempCacheCleanerAdapter
): Promise<number> {
  const adapter = adapterOverride ?? (await resolveDefaultCleanerAdapter());
  if (!adapter) return 0;

  let removed = 0;
  try {
    const files = await adapter.listCacheFiles();
    for (const file of files) {
      if (!isTempExportFilename(file)) continue;
      await adapter.deleteCacheFile(file);
      removed += 1;
    }
  } catch {
    // Non-fatal cleanup error
  }
  return removed;
}
