import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View, type AppStateStatus } from 'react-native';
import { useTranslation } from 'react-i18next';
import { shouldAutoLock, verifyPinWithThrottling } from '../security/appLock';
import { authenticateWithBiometrics } from '../security/biometricAuth';
import { hashPinPbkdf2 } from '../security/universalCrypto';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from '../theme/ThemeProvider';
import { BrandLoader } from './BrandLoader';
import { BrandLogo } from './BrandLogo';
import { Card } from './Card';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

/**
 * Legacy 16-char hash kept strictly for backward-compatible verification of older PIN records.
 */
function hashPinLegacy(pin: string, saltHex: string): string {
  let h1 = 0xdeadbeef ^ saltHex.length;
  let h2 = 0x41c6ce57 ^ pin.length;
  const combined = `${saltHex}:${pin}:lifeguard-pin-v1`;
  for (let i = 0; i < combined.length; i++) {
    const ch = combined.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Cryptographic PIN hashing using PBKDF2-HMAC-SHA256 (60,000 iterations, 256-bit output).
 */
export async function hashPinSalted(pin: string, saltHex: string): Promise<string> {
  return hashPinPbkdf2(pin, saltHex);
}

/**
 * Picks PBKDF2-SHA256 (64-char hex) or legacy 16-char hash depending on stored record format.
 */
export function selectPinHashFn(storedHashHex: string) {
  return storedHashHex.length === 16 ? hashPinLegacy : hashPinPbkdf2;
}

export function AppLockGate({ children }: { children: React.ReactNode }) {
  const { colors, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const appLockEnabled = useAppStore((s) => s.appLockEnabled);
  const biometricEnabled = useAppStore((s) => s.biometricEnabled);
  const pinRecord = useAppStore((s) => s.pinRecord);
  const pinLockState = useAppStore((s) => s.pinLockState);
  const autoLockMs = useAppStore((s) => s.autoLockMs);
  const isLocked = useAppStore((s) => s.isLocked);
  const lockApp = useAppStore((s) => s.lockApp);
  const unlockApp = useAppStore((s) => s.unlockApp);
  const setPinLockState = useAppStore((s) => s.setPinLockState);

  const [isBackgrounded, setIsBackgrounded] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const backgroundedAtRef = useRef<number | null>(null);
  const bioAttemptedRef = useRef(false);

  const handleBiometricUnlock = useCallback(async () => {
    if (isUnlocking) return;
    setIsUnlocking(true);
    setError(null);
    try {
      const res = await authenticateWithBiometrics({
        promptMessage: t('security.biometricPrompt'),
        cancelLabel: t('common.cancel'),
        fallbackLabel: t('security.enterPin'),
      });
      if (res.ok) {
        setPinInput('');
        setError(null);
        unlockApp();
      } else if (res.error && res.error !== 'user_cancel' && res.error !== 'system_cancel') {
        setError(t('security.biometricFailed'));
      }
    } finally {
      setIsUnlocking(false);
    }
  }, [isUnlocking, t, unlockApp]);

  useEffect(() => {
    if (!isLocked) {
      bioAttemptedRef.current = false;
      return;
    }
    if (appLockEnabled && isLocked && !isBackgrounded && biometricEnabled && !bioAttemptedRef.current) {
      bioAttemptedRef.current = true;
      void handleBiometricUnlock();
    }
  }, [appLockEnabled, biometricEnabled, handleBiometricUnlock, isBackgrounded, isLocked]);

  // Block screenshots, screen recording, and OS task-switcher previews on Android/iOS
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    void import('expo-screen-capture')
      .then((ScreenCapture) => {
        if (active) {
          return ScreenCapture.preventScreenCaptureAsync('lifeguard-sensitive-screen');
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      active = false;
      void import('expo-screen-capture')
        .then((ScreenCapture) => ScreenCapture.allowScreenCaptureAsync('lifeguard-sensitive-screen'))
        .catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        setIsBackgrounded(true);
        backgroundedAtRef.current = Date.now();
      } else if (nextState === 'active') {
        setIsBackgrounded(false);
        if (appLockEnabled && shouldAutoLock(backgroundedAtRef.current, autoLockMs)) {
          lockApp();
        }
        backgroundedAtRef.current = null;
      }
    });
    return () => subscription.remove();
  }, [appLockEnabled, autoLockMs, lockApp]);

  const handleUnlock = async () => {
    if (isUnlocking) return;
    if (!pinRecord) {
      unlockApp();
      return;
    }
    setIsUnlocking(true);
    try {
      const result = await verifyPinWithThrottling({
        pin: pinInput,
        stored: pinRecord,
        state: pinLockState,
        hashPin: selectPinHashFn(pinRecord.hashHex),
      });
      setPinLockState(result.nextState);
      if (result.ok) {
        setPinInput('');
        setError(null);
        unlockApp();
        return;
      }
      if (result.remainingLockoutMs > 0) {
        const secs = Math.ceil(result.remainingLockoutMs / 1000);
        setError(t('security.pinThrottled', { seconds: secs }));
      } else {
        setError(t('security.pinIncorrect'));
      }
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <View style={styles.root}>
      {children}

      {isBackgrounded && (
        <View style={[styles.overlay, { backgroundColor: colors.background }]}>
          <BrandLogo variant="lockup" size={88} />
        </View>
      )}

      {appLockEnabled && isLocked && !isBackgrounded && (
        <View style={[styles.overlay, { backgroundColor: colors.background, padding: spacing.xl }]}>
          <Card elevated style={{ width: '100%', maxWidth: 380, gap: spacing.md }}>
            <View style={{ alignItems: 'center', gap: spacing.sm }}>
              {isUnlocking ? (
                <BrandLoader size={76} />
              ) : (
                <BrandLogo variant="icon" size={64} />
              )}
              <Text style={[typography.heading2, { color: colors.textPrimary }]}>
                {t('security.unlockTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('security.unlockSubtitle')}
              </Text>
            </View>
            <FormInput
              label={t('security.enterPin')}
              value={pinInput}
              onChangeText={setPinInput}
              keyboardType="number-pad"
              secureTextEntry
              error={error}
            />
            <PrimaryButton
              label={t('security.unlockButton')}
              disabled={isUnlocking}
              onPress={() => void handleUnlock()}
            />
            {biometricEnabled && (
              <PrimaryButton
                label={t('security.biometricUnlockButton')}
                variant="secondary"
                disabled={isUnlocking}
                onPress={() => void handleBiometricUnlock()}
              />
            )}
          </Card>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
});
