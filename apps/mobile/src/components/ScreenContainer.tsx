import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useTheme } from '../theme/ThemeProvider';

interface ScreenContainerProps {
  header?: React.ReactNode;
  children: React.ReactNode;
  scrollable?: boolean;
  scrollResetKey?: string | number | null;
  style?: ViewStyle;
}

export function ScreenContainer({
  header,
  children,
  scrollable = true,
  scrollResetKey,
  style,
}: ScreenContainerProps) {
  const { colors, layout, spacing } = useTheme();
  const { isDesktopWeb } = useResponsiveLayout();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (scrollResetKey !== undefined) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [scrollResetKey]);

  const contentMaxWidth = isDesktopWeb ? 1080 : 680;
  const horizontalPadding = isDesktopWeb ? 32 : layout.screenPaddingHorizontal;

  const innerStyle: ViewStyle = {
    width: '100%',
    maxWidth: contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: horizontalPadding,
    paddingTop: header ? (isDesktopWeb ? spacing.lg : spacing.md) : spacing.lg,
    paddingBottom: spacing['3xl'],
    gap: spacing.lg,
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      {header ? (
        <View
          style={[
            styles.stickyHeaderOuter,
            {
              backgroundColor: colors.background,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.stickyHeaderInner,
              {
                maxWidth: contentMaxWidth,
                paddingHorizontal: horizontalPadding,
                paddingTop: isDesktopWeb ? spacing.md : spacing.sm,
                paddingBottom: isDesktopWeb ? spacing.md : spacing.sm,
                gap: spacing.sm,
              },
            ]}
          >
            {header}
          </View>
        </View>
      ) : null}

      {scrollable ? (
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[innerStyle, style]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, innerStyle, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  stickyHeaderOuter: {
    width: '100%',
    borderBottomWidth: 1,
    zIndex: 10,
  },
  stickyHeaderInner: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
});
