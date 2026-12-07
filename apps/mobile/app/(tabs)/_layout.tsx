import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { Activity, BookOpen, Home, ShieldCheck, UserRound, Wallet } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../../src/components/BrandLogo';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useTheme } from '../../src/theme/ThemeProvider';

interface SidebarItem {
  key: string;
  href: '/(tabs)' | '/(tabs)/activity' | '/(tabs)/protection' | '/(tabs)/assets' | '/(tabs)/profile';
  matchPaths: string[];
  label: string;
  icon: (color: string) => React.ReactNode;
}

export default function TabsLayout() {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();
  const { isDesktopWeb } = useResponsiveLayout();
  const pathname = usePathname();
  const router = useRouter();

  const sidebarItems: SidebarItem[] = [
    {
      key: 'index',
      href: '/(tabs)',
      matchPaths: ['/', '/index'],
      label: t('tabs.home'),
      icon: (color) => <Home color={color} size={19} />,
    },
    {
      key: 'activity',
      href: '/(tabs)/activity',
      matchPaths: ['/activity'],
      label: t('tabs.activity'),
      icon: (color) => <Activity color={color} size={19} />,
    },
    {
      key: 'protection',
      href: '/(tabs)/protection',
      matchPaths: ['/protection'],
      label: t('tabs.protection'),
      icon: (color) => <ShieldCheck color={color} size={19} />,
    },
    {
      key: 'assets',
      href: '/(tabs)/assets',
      matchPaths: ['/assets'],
      label: t('tabs.assets'),
      icon: (color) => <Wallet color={color} size={19} />,
    },
    {
      key: 'profile',
      href: '/(tabs)/profile',
      matchPaths: ['/profile'],
      label: t('tabs.profile'),
      icon: (color) => <UserRound color={color} size={19} />,
    },
  ];

  const tabsNavigator = (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: isDesktopWeb
          ? { display: 'none' }
          : {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              height: 76,
              paddingTop: 6,
              paddingBottom: 10,
            },
        tabBarItemStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          paddingVertical: 2,
        },
        tabBarIconStyle: {
          height: 22,
          marginBottom: 2,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          lineHeight: 18,
          fontWeight: '500',
          paddingBottom: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color }) => <Home color={color} size={20} />,
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: t('tabs.activity'),
          tabBarIcon: ({ color }) => <Activity color={color} size={20} />,
        }}
      />
      <Tabs.Screen
        name="protection"
        options={{
          title: t('tabs.protection'),
          tabBarIcon: ({ color }) => <ShieldCheck color={color} size={20} />,
        }}
      />
      <Tabs.Screen
        name="assets"
        options={{
          title: t('tabs.assets'),
          tabBarIcon: ({ color }) => <Wallet color={color} size={20} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color }) => <UserRound color={color} size={20} />,
        }}
      />
    </Tabs>
  );

  if (!isDesktopWeb) {
    return tabsNavigator;
  }

  return (
    <View style={[styles.desktopShell, { backgroundColor: colors.background }]}>
      {/* DESKTOP LEFT SIDEBAR */}
      <View
        style={[
          styles.sidebar,
          {
            backgroundColor: colors.secondaryBackground,
            borderRightColor: colors.border,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.lg,
          },
        ]}
      >
        <View style={[styles.brandRow, { paddingHorizontal: spacing.xs, marginBottom: spacing.xl }]}>
          <BrandLogo variant="icon" size={38} />
          <View style={{ flex: 1 }}>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '700' }]}>
              Lifeguard
            </Text>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>
              Finance
            </Text>
          </View>
        </View>

        <View style={{ gap: 6, flex: 1 }}>
          {sidebarItems.map((item) => {
            const active = item.matchPaths.includes(pathname);
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => router.replace(item.href)}
                style={(state) => {
                  const hovered = Boolean((state as { hovered?: boolean }).hovered);
                  return [
                    styles.navItem,
                    {
                      borderRadius: radius.button,
                      backgroundColor: active
                        ? colors.surfaceElevated
                        : hovered
                          ? colors.surface
                          : 'transparent',
                      borderColor: active ? colors.primary : 'transparent',
                    },
                  ];
                }}
              >
                {item.icon(active ? colors.primary : colors.textSecondary)}
                <Text
                  style={[
                    typography.body,
                    {
                      color: active ? colors.textPrimary : colors.textSecondary,
                      fontWeight: active ? '700' : '500',
                      flex: 1,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}

          <View
            style={[
              styles.divider,
              { backgroundColor: colors.border, marginVertical: spacing.md },
            ]}
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/help')}
            style={(state) => {
              const hovered = Boolean((state as { hovered?: boolean }).hovered);
              return [
                styles.navItem,
                {
                  borderRadius: radius.button,
                  backgroundColor: hovered ? colors.surface : 'transparent',
                  borderColor: 'transparent',
                },
              ];
            }}
          >
            <BookOpen color={colors.accent} size={19} />
            <Text
              style={[typography.body, { color: colors.textSecondary, fontWeight: '500', flex: 1 }]}
              numberOfLines={1}
            >
              {t('manual.title')}
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.sidebarFooter,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.input,
              padding: spacing.sm,
            },
          ]}
        >
          <View style={styles.statusDotRow}>
            <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
              Offline-First PWA
            </Text>
          </View>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {`v${Constants.expoConfig?.version ?? '0.2.0'} · Local Encrypted`}
          </Text>
        </View>
      </View>

      {/* DESKTOP MAIN CONTENT */}
      <View style={styles.desktopMain}>{tabsNavigator}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  desktopShell: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 248,
    borderRightWidth: 1,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  sidebarFooter: {
    borderWidth: 1,
    gap: 3,
  },
  statusDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  desktopMain: {
    flex: 1,
    minWidth: 0,
  },
});
