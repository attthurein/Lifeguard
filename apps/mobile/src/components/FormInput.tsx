import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  error?: string | null;
}

export function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry = false,
  error,
}: FormInputProps) {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        style={[
          styles.input,
          typography.bodyLarge,
          {
            minHeight: layout.minTouchTarget,
            borderRadius: radius.input,
            backgroundColor: colors.surfaceElevated,
            borderColor: error ? colors.critical : isFocused ? colors.primary : colors.border,
            color: colors.textPrimary,
            paddingHorizontal: spacing.md,
            outlineStyle: 'none',
          } as never,
        ]}
      />
      {error ? (
        <Text style={[typography.caption, { color: colors.critical }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
  },
});
