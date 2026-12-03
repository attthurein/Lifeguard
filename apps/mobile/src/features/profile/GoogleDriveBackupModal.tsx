import React, { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { CheckCircle2, Cloud, LogOut, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BackupError } from '../../security/backupCrypto';
import {
  downloadDriveBackup,
  getGoogleOAuthClientId,
  GOOGLE_DRIVE_APPDATA_SCOPE,
  isGoogleDriveBackupConfigured,
  listDriveBackups,
  uploadEncryptedBackupToDrive,
  type DriveBackupFileMeta,
} from '../../security/googleDriveBackup';
import {
  exportEncryptedBackupJson,
  importEncryptedBackupJson,
} from '../../security/webBackupService';
import { useAppStore } from '../../store/useAppStore';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

interface GoogleDriveBackupModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenLocalBackup: () => void;
}

export function GoogleDriveBackupModal({
  visible,
  onClose,
  onOpenLocalBackup,
}: GoogleDriveBackupModalProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const setLastBackupAt = useAppStore((s) => s.setLastBackupAt);
  const exportSnapshotJson = useFinancialStore((s) => s.exportSnapshotJson);
  const importSnapshotJson = useFinancialStore((s) => s.importSnapshotJson);

  const isConfigured = isGoogleDriveBackupConfigured();
  const webClientId = getGoogleOAuthClientId();
  const androidClientId =
    (typeof process !== 'undefined'
      ? process.env?.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID
      : undefined) || webClientId;
  const iosClientId =
    (typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID : undefined) ||
    webClientId;

  const activeClientId =
    Platform.OS === 'android'
      ? androidClientId
      : Platform.OS === 'ios'
        ? iosClientId
        : webClientId;

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveBackupFileMeta[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshBackups = useCallback(async (token: string) => {
    try {
      setBusy(true);
      setError(null);
      const files = await listDriveBackups({ accessToken: token });
      setDriveFiles(files);
      setSelectedFileId(files[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Google Drive backups.');
    } finally {
      setBusy(false);
    }
  }, []);

  const handleGoogleSignIn = async () => {
    if (!activeClientId) {
      setError(t('security.googleDriveSetupHint'));
      return;
    }

    try {
      setBusy(true);
      setError(null);
      const isWeb = Platform.OS === 'web';
      const redirectUri = AuthSession.makeRedirectUri();
      const request = new AuthSession.AuthRequest({
        clientId: activeClientId,
        redirectUri,
        scopes: [GOOGLE_DRIVE_APPDATA_SCOPE],
        responseType: isWeb ? AuthSession.ResponseType.Token : AuthSession.ResponseType.Code,
        usePKCE: !isWeb,
      });

      const result = await request.promptAsync(GOOGLE_DISCOVERY);
      if (result.type === 'success') {
        let token = result.authentication?.accessToken ?? result.params?.access_token ?? null;
        if (!token && result.params?.code) {
          const tokenResponse = await AuthSession.exchangeCodeAsync(
            {
              clientId: activeClientId,
              code: result.params.code,
              redirectUri,
              extraParams: request.codeVerifier
                ? { code_verifier: request.codeVerifier }
                : undefined,
            },
            GOOGLE_DISCOVERY,
          );
          token = tokenResponse.accessToken ?? null;
        }

        if (token) {
          setAccessToken(token);
          await refreshBackups(token);
        } else {
          setError('Google sign-in did not return an access token.');
        }
      } else if (result.type === 'error') {
        setError(result.error?.message ?? 'Google sign-in failed.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadToDrive = async () => {
    if (!accessToken) return;
    try {
      setBusy(true);
      setError(null);
      const snapshotJson = exportSnapshotJson();
      const encryptedJson = await exportEncryptedBackupJson(snapshotJson, password);
      const stamp = new Date().toISOString().slice(0, 10);
      await uploadEncryptedBackupToDrive({
        accessToken,
        filename: `lifeguard-backup-${stamp}.lgb.json`,
        encryptedJson,
      });
      setLastBackupAt(new Date().toISOString().slice(0, 16).replace('T', ' '));
      setPassword('');
      showToast(t('security.googleDriveUploadSuccess'), 'success');
      await refreshBackups(accessToken);
    } catch (err) {
      if (err instanceof BackupError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Google Drive upload failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFromDrive = async () => {
    if (!accessToken || !selectedFileId) return;
    try {
      setBusy(true);
      setError(null);
      const encryptedJson = await downloadDriveBackup({
        accessToken,
        fileId: selectedFileId,
      });
      const decryptedJson = await importEncryptedBackupJson(encryptedJson, password);
      importSnapshotJson(decryptedJson);
      setPassword('');
      showToast(t('security.restoreSuccess'), 'success');
      onClose();
    } catch (err) {
      if (err instanceof BackupError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Google Drive restore failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheetModal visible={visible} title={t('security.googleDriveTitle')} onClose={onClose}>
      {!accessToken ? (
        <View style={{ gap: spacing.md }}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('security.backupWarning')}
          </Text>
          {!isConfigured && (
            <View
              style={[
                styles.infoBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.warning }]}>
                {t('security.googleDriveSetupHint')}
              </Text>
            </View>
          )}
          {error ? <Text style={[typography.caption, { color: colors.critical }]}>{error}</Text> : null}
          <PrimaryButton
            label={t('security.googleDriveSignIn')}
            disabled={!isConfigured || busy}
            onPress={() => {
              void handleGoogleSignIn();
            }}
          />
          <PrimaryButton
            label={t('security.backupAction')}
            variant="secondary"
            onPress={onOpenLocalBackup}
          />
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <View
            style={[
              styles.connectedRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.success,
                borderRadius: radius.input,
              },
            ]}
          >
            <Cloud size={18} color={colors.success} />
            <Text style={[typography.caption, { color: colors.success, fontWeight: '700', flex: 1 }]}>
              {t('security.googleDriveConnected')}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setAccessToken(null);
                setDriveFiles([]);
                setSelectedFileId(null);
                setPassword('');
                setError(null);
              }}
              style={styles.iconAction}
            >
              <LogOut size={15} color={colors.textMuted} />
            </Pressable>
          </View>

          <FormInput
            label={t('security.backupPasswordLabel')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={error}
          />

          <PrimaryButton
            label={t('security.googleDriveUpload')}
            disabled={busy || !password.trim()}
            onPress={() => void handleUploadToDrive()}
          />

          <View style={{ gap: spacing.xs }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
                {t('security.googleDriveBackupsList').toUpperCase()}
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void refreshBackups(accessToken)}
                style={styles.refreshBtn}
              >
                <RefreshCw size={13} color={colors.primary} />
                <Text style={[typography.caption, { color: colors.primary, fontWeight: '600' }]}>
                  {t('security.googleDriveRefresh')}
                </Text>
              </Pressable>
            </View>

            {driveFiles.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('security.googleDriveNoBackups')}
              </Text>
            ) : (
              driveFiles.map((file) => {
                const selected = selectedFileId === file.id;
                return (
                  <Pressable
                    key={file.id}
                    accessibilityRole="button"
                    onPress={() => setSelectedFileId(file.id)}
                    style={[
                      styles.fileRow,
                      {
                        backgroundColor: selected ? colors.surfaceElevated : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                        borderRadius: radius.input,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}
                        numberOfLines={1}
                      >
                        {file.name}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>
                        {file.modifiedTime.slice(0, 16).replace('T', ' ')}
                      </Text>
                    </View>
                    {selected && <CheckCircle2 size={18} color={colors.primary} />}
                  </Pressable>
                );
              })
            )}
          </View>

          {driveFiles.length > 0 && (
            <PrimaryButton
              label={t('security.googleDriveRestoreSelected')}
              variant="secondary"
              disabled={busy || !selectedFileId || !password.trim()}
              onPress={() => void handleRestoreFromDrive()}
            />
          )}
        </View>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  infoBox: {
    padding: 12,
    borderWidth: 1,
  },
  connectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  iconAction: {
    padding: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
});
