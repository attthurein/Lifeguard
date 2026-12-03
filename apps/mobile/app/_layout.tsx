import '../src/i18n';
import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppLockGate } from '../src/components/AppLockGate';
import { BrandLoadingOverlay } from '../src/components/BrandLoader';
import { ToastBanner } from '../src/components/ToastBanner';
import { cleanupTempExportFiles } from '../src/security/tempFileCleaner';
import {
  initializeLocalPersistence,
  stopPersistenceSubscriptions,
} from '../src/services/localPersistence';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';

function RootNavigator() {
  const { resolvedScheme, colors } = useTheme();
  const { i18n } = useTranslation();
  const [isBooting, setIsBooting] = useState(true);

  useEffect(() => {
    let active = true;
    const minSplash = new Promise<void>((resolve) => setTimeout(resolve, 450));
    const hydrate = initializeLocalPersistence({
      onLanguageRestored: (lang) => {
        void i18n.changeLanguage(lang);
      },
    }).catch(() => undefined);
    void cleanupTempExportFiles();

    void Promise.all([minSplash, hydrate]).then(() => {
      if (active) {
        setIsBooting(false);
      }
    });

    return () => {
      active = false;
      stopPersistenceSubscriptions();
    };
  }, [i18n]);

  return (
    <AppLockGate>
      <StatusBar style={resolvedScheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
      </Stack>
      <BrandLoadingOverlay
        visible={isBooting}
        solid
        showBrandName
        label="Protect Your Future."
      />
      <ToastBanner />
    </AppLockGate>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
