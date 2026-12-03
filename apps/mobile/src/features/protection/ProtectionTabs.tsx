import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';

export type ProtectionSubTab = 'emergency' | 'simulator' | 'insurance';

interface ProtectionTabsProps {
  activeTab: ProtectionSubTab;
  onChange: (tab: ProtectionSubTab) => void;
}

export function ProtectionTabs({ activeTab, onChange }: ProtectionTabsProps) {
  const { colors, radius, typography } = useTheme();
  const { t } = useTranslation();

  const tabs: { key: ProtectionSubTab; label: string }[] = [
    { key: 'emergency', label: t('protection.tabEmergency') },
    { key: 'simulator', label: t('protection.tabSimulator') },
    { key: 'insurance', label: t('protection.tabInsurance') },
  ];

  return (
    <View
      style={[
        styles.segmented,
        {
          backgroundColor: colors.secondaryBackground,
          borderColor: colors.border,
          borderRadius: radius.button,
          padding: 4,
        },
      ]}
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab.key)}
            style={[
              styles.item,
              {
                minHeight: 42,
                borderRadius: radius.input,
                backgroundColor: active ? colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                typography.caption,
                { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '600' },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    gap: 4,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});
