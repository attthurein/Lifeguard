import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { PrimaryButton } from './PrimaryButton';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.dialog,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: destructive ? colors.critical : colors.border,
              borderRadius: radius.card,
              padding: spacing.xl,
              gap: spacing.md,
            },
          ]}
        >
          <View style={styles.titleRow}>
            <AlertTriangle size={22} color={destructive ? colors.critical : colors.warning} />
            <Text style={[typography.heading3, { color: colors.textPrimary, flex: 1 }]}>
              {title}
            </Text>
          </View>
          <Text style={[typography.body, { color: colors.textSecondary }]}>{message}</Text>
          <View style={[styles.actions, { gap: spacing.sm }]}>
            <PrimaryButton
              label={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              style={{ flex: 1 }}
            />
            <PrimaryButton
              label={confirmLabel}
              onPress={onConfirm}
              style={{
                flex: 1,
                backgroundColor: destructive ? colors.critical : colors.primary,
                borderColor: destructive ? colors.critical : colors.primary,
              }}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 12, 22, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 4,
  },
});
