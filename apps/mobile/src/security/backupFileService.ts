import { pickWebBackupFile, triggerWebBackupDownload } from './webBackupService';

export interface SaveBackupResult {
  saved: boolean;
  method: 'web-download' | 'native-share' | 'native-local' | 'none';
  uri?: string;
}

export interface PickedBackupFile {
  name: string;
  content: string;
}

export interface NativeBackupFileAdapter {
  writeTempFile(filename: string, content: string): Promise<string>;
  canShare(): Promise<boolean>;
  shareFile(uri: string, filename: string): Promise<void>;
  pickDocument(): Promise<PickedBackupFile | null>;
}

function isWebRuntime(): boolean {
  const g = globalThis as unknown as { document?: unknown; window?: unknown };
  return Boolean(g.document && g.window);
}

function isNodeTestRuntime(): boolean {
  return (
    typeof process !== 'undefined' &&
    Boolean(process.versions?.node) &&
    typeof (globalThis as unknown as { navigator?: { product?: string } }).navigator?.product !==
      'string'
  );
}

async function createDefaultNativeAdapter(): Promise<NativeBackupFileAdapter | null> {
  if (isWebRuntime() || isNodeTestRuntime()) {
    return null;
  }

  try {
    const FileSystem = await import('expo-file-system');
    const Sharing = await import('expo-sharing');
    const DocumentPicker = await import('expo-document-picker');

    return {
      async writeTempFile(filename, content) {
        const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
        if (!baseDir) {
          throw new Error('No writable local directory available on device.');
        }
        const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
        const uri = `${baseDir}${safeName}`;
        await FileSystem.writeAsStringAsync(uri, content, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        return uri;
      },
      async canShare() {
        return Sharing.isAvailableAsync();
      },
      async shareFile(uri, filename) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: filename,
          UTI: 'public.json',
        });
      },
      async pickDocument() {
        const res = await DocumentPicker.getDocumentAsync({
          type: ['application/json', 'text/plain', '*/*'],
          copyToCacheDirectory: true,
          multiple: false,
        });
        if (res.canceled || !res.assets || res.assets.length === 0) {
          return null;
        }
        const asset = res.assets[0]!;
        const content = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        return {
          name: asset.name || 'backup.lgb.json',
          content,
        };
      },
    };
  } catch {
    return null;
  }
}

/**
 * Exports an encrypted backup file:
 * - On Web: triggers browser file download.
 * - On iOS/Android: writes to local cache/sandbox and opens the native Share Sheet.
 */
export async function saveBackupFile(
  content: string,
  filename: string,
  nativeAdapterOverride?: NativeBackupFileAdapter
): Promise<SaveBackupResult> {
  if (!nativeAdapterOverride && isWebRuntime()) {
    const ok = triggerWebBackupDownload(content, filename);
    return { saved: ok, method: ok ? 'web-download' : 'none' };
  }

  const adapter = nativeAdapterOverride ?? (await createDefaultNativeAdapter());
  if (!adapter) {
    return { saved: false, method: 'none' };
  }

  const uri = await adapter.writeTempFile(filename, content);
  const shareable = await adapter.canShare();
  if (shareable) {
    await adapter.shareFile(uri, filename);
    return { saved: true, method: 'native-share', uri };
  }

  return { saved: true, method: 'native-local', uri };
}

/**
 * Picks an encrypted backup file (.lgb.json / .json) from the device:
 * - On Web: opens the browser file input picker.
 * - On iOS/Android: opens the native system Document Picker and reads UTF-8 content.
 */
export async function pickBackupFile(
  nativeAdapterOverride?: NativeBackupFileAdapter
): Promise<PickedBackupFile | null> {
  if (!nativeAdapterOverride && isWebRuntime()) {
    return pickWebBackupFile();
  }

  const adapter = nativeAdapterOverride ?? (await createDefaultNativeAdapter());
  if (!adapter) {
    return null;
  }

  return adapter.pickDocument();
}
