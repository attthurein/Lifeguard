import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useTheme } from '../theme/ThemeProvider';

interface BottomSheetModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function BottomSheetModal({
  visible,
  title,
  onClose,
  children,
}: BottomSheetModalProps) {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { isDesktopWeb } = useResponsiveLayout();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isDesktopWeb ? 'fade' : 'slide'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, isDesktopWeb && styles.desktopBackdrop]}
      >
        <Pressable
          style={isDesktopWeb ? StyleSheet.absoluteFill : styles.dismissArea}
          onPress={onClose}
        />
        <View
          style={[
            styles.sheet,
            isDesktopWeb
              ? {
                  maxWidth: 540,
                  maxHeight: '84%',
                  borderRadius: radius.card + 6,
                  borderWidth: 1,
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  paddingHorizontal: spacing.xl,
                  paddingTop: spacing.lg,
                  paddingBottom: spacing.xl,
                }
              : {
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                  borderTopLeftRadius: radius.card + 8,
                  borderTopRightRadius: radius.card + 8,
                  paddingHorizontal: layout.screenPaddingHorizontal,
                  paddingBottom: spacing.xl,
                },
          ]}
        >
          {!isDesktopWeb && (
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: colors.border }]} />
            </View>
          )}
          <View style={[styles.header, { marginBottom: spacing.md }]}>
            <Text style={[typography.heading3, { color: colors.textPrimary, flex: 1 }]}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.full,
                },
              ]}
            >
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 12, 22, 0.72)',
    justifyContent: 'flex-end',
  },
  desktopBackdrop: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    maxHeight: '88%',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
