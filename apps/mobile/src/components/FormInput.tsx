import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { formatAmountInputWithCommas } from '../utils/formatMoney';

interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  formatCommas?: boolean;
  error?: string | null;
}

export function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry = false,
  formatCommas,
  error,
}: FormInputProps) {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  const shouldFormatCommas = formatCommas ?? keyboardType === 'decimal-pad';
  const displayValue = shouldFormatCommas ? formatAmountInputWithCommas(value) : value;

  const handleChangeText = (next: string) => {
    if (shouldFormatCommas) {
      onChangeText(formatAmountInputWithCommas(next));
      return;
    }
    onChangeText(next);
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
        {label}
      </Text>
      <View
        style={[
          styles.inputWrapper,
          {
            minHeight: layout.minTouchTarget,
            borderRadius: radius.input,
            backgroundColor: colors.surfaceElevated,
            borderColor: error ? colors.critical : isFocused ? colors.primary : colors.border,
          },
        ]}
      >
        <TextInput
          value={displayValue}
          onChangeText={handleChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry && !isRevealed}
          style={[
            styles.input,
            typography.bodyLarge,
            {
              color: colors.textPrimary,
              paddingLeft: spacing.md,
              paddingRight: secureTextEntry ? spacing.xs : spacing.md,
              outlineStyle: 'none',
            } as never,
          ]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isRevealed ? 'Hide password' : 'Show password'}
            onPress={() => setIsRevealed((v) => !v)}
            style={styles.eyeBtn}
          >
            {isRevealed ? (
              <EyeOff size={18} color={colors.textMuted} />
            ) : (
              <Eye size={18} color={colors.textMuted} />
            )}
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={[typography.caption, { color: colors.critical }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
