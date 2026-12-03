export const GOOGLE_DRIVE_APPDATA_SCOPE =
  'https://www.googleapis.com/auth/drive.appdata' as const;

export interface DriveBackupFileMeta {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
}

export type FetchLike = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }
) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}>;

export function getGoogleOAuthClientId(): string | null {
  const id =
    (typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_GOOGLE_CLIENT_ID : undefined) ?? '';
  return id.trim() ? id.trim() : null;
}

export function isGoogleDriveBackupConfigured(): boolean {
  return getGoogleOAuthClientId() !== null;
}

/**
 * Guards against ever uploading unencrypted plaintext to Google Drive.
 * Only validated Lifeguard Finance encrypted archives (.lgb.json) are permitted.
 */
export function assertEncryptedArchiveJson(json: string): void {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(json) as Record<string, unknown>;
  } catch {
    throw new Error('Backup payload is not valid JSON.');
  }
  const manifest = parsed.manifest as Record<string, unknown> | undefined;
  if (
    !manifest ||
    manifest.app !== 'Lifeguard Finance' ||
    typeof parsed.ciphertextBase64 !== 'string' ||
    typeof parsed.authTagBase64 !== 'string'
  ) {
    throw new Error('Refusing to upload unencrypted data to Google Drive.');
  }
}

/**
 * Uploads an encrypted .lgb.json backup into the user's private Google Drive appDataFolder.
 * Zero-knowledge: encryption happens on-device before calling this function.
 */
export async function uploadEncryptedBackupToDrive(params: {
  accessToken: string;
  filename: string;
  encryptedJson: string;
  fetchFn?: FetchLike;
}): Promise<DriveBackupFileMeta> {
  assertEncryptedArchiveJson(params.encryptedJson);
  const fetcher: FetchLike = params.fetchFn ?? (globalThis.fetch as unknown as FetchLike);
  if (!fetcher) {
    throw new Error('Fetch API is unavailable in this environment.');
  }

  const boundary = `lifeguard_boundary_${Date.now()}`;
  const metadata = JSON.stringify({
    name: params.filename,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  });

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${params.encryptedJson}\r\n` +
    `--${boundary}--`;

  const res = await fetcher(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!res.ok) {
    throw new Error(`Google Drive upload failed (HTTP ${res.status}).`);
  }

  return (await res.json()) as DriveBackupFileMeta;
}

/**
 * Lists encrypted Lifeguard backup files stored in the user's hidden Google Drive appDataFolder.
 */
export async function listDriveBackups(params: {
  accessToken: string;
  fetchFn?: FetchLike;
}): Promise<DriveBackupFileMeta[]> {
  const fetcher: FetchLike = params.fetchFn ?? (globalThis.fetch as unknown as FetchLike);
  if (!fetcher) {
    throw new Error('Fetch API is unavailable in this environment.');
  }

  const url =
    'https://www.googleapis.com/drive/v3/files' +
    '?spaces=appDataFolder' +
    '&fields=files(id,name,modifiedTime,size)' +
    '&orderBy=modifiedTime%20desc' +
    '&pageSize=10';

  const res = await fetcher(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to list Google Drive backups (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as { files?: DriveBackupFileMeta[] };
  return (data.files ?? []).filter((f) => f.name.endsWith('.lgb.json'));
}

/**
 * Downloads an encrypted .lgb.json backup from Google Drive appDataFolder by fileId.
 */
export async function downloadDriveBackup(params: {
  accessToken: string;
  fileId: string;
  fetchFn?: FetchLike;
}): Promise<string> {
  const fetcher: FetchLike = params.fetchFn ?? (globalThis.fetch as unknown as FetchLike);
  if (!fetcher) {
    throw new Error('Fetch API is unavailable in this environment.');
  }

  const res = await fetcher(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(params.fileId)}?alt=media`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
      },
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to download Google Drive backup (HTTP ${res.status}).`);
  }

  return res.text();
}
