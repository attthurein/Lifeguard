import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pencil, Trash2 } from 'lucide-react-native';
import type { SupportedCurrencyCode } from '@lifeguard/contracts';
import { useTranslation } from 'react-i18next';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SelectDropdown } from '../../components/SelectDropdown';
import { useAppStore } from '../../store/useAppStore';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { formatAmountInputWithCommas, getCurrencyMeta } from '../../utils/formatMoney';
import {
  getExchangeRate,
  ISO_CURRENCY_DROPDOWN_OPTIONS,
  makeRatePairKey,
  summarizeCurrenciesInUse,
} from '../../utils/multiCurrency';

interface ExchangeRatesModalProps {
  visible: boolean;
  onClose: () => void;
}

const COMMON_SECONDARY_CURRENCIES: SupportedCurrencyCode[] = ['USD', 'MMK', 'THB', 'SGD'];

function formatRateForInput(rate: number): string {
  const formatted =
    rate >= 100
      ? String(Math.round(rate * 100) / 100)
      : rate >= 1
        ? String(Math.round(rate * 10000) / 10000)
        : rate.toFixed(6).replace(/\.?0+$/, '');
  return formatAmountInputWithCommas(formatted);
}

export function ExchangeRatesModal({ visible, onClose }: ExchangeRatesModalProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const incomes = useFinancialStore((s) => s.incomes);
  const expenses = useFinancialStore((s) => s.expenses);
  const transfers = useFinancialStore((s) => s.transfers);
  const assets = useFinancialStore((s) => s.assets);
  const liabilities = useFinancialStore((s) => s.liabilities);
  const customExchangeRates = useFinancialStore((s) => s.customExchangeRates);
  const setExchangeRate = useFinancialStore((s) => s.setExchangeRate);
  const removeExchangeRate = useFinancialStore((s) => s.removeExchangeRate);
  const resetExchangeRates = useFinancialStore((s) => s.resetExchangeRates);

  const selectableCurrencyOptions = useMemo(
    () => ISO_CURRENCY_DROPDOWN_OPTIONS.filter((opt) => opt.value !== currencyCode),
    [currencyCode]
  );

  const defaultSelectedCurrency = (
    currencyCode === 'USD' ? 'MMK' : 'USD'
  ) as SupportedCurrencyCode;

  const [selectedCurrency, setSelectedCurrency] =
    useState<SupportedCurrencyCode>(defaultSelectedCurrency);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [rateInput, setRateInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const listedCurrencies = useMemo(() => {
    const merged = new Set<SupportedCurrencyCode>();

    // 1. Any currency that has a custom rate configured with the base currency
    for (const pairKey of Object.keys(customExchangeRates)) {
      const [from, to] = pairKey.split('->');
      if (from && to) {
        if (to === currencyCode && from !== currencyCode) {
          merged.add(from as SupportedCurrencyCode);
        } else if (from === currencyCode && to !== currencyCode) {
          merged.add(to as SupportedCurrencyCode);
        }
      }
    }

    // 2. Any currency currently used in records
    const used = summarizeCurrenciesInUse({
      activeCurrency: currencyCode,
      incomes,
      expenses,
      transfers,
      assets,
      liabilities,
    }).filter((c) => c.code !== currencyCode && c.count > 0);
    for (const item of used) {
      merged.add(item.code);
    }

    // 3. Common reference currencies so list is never blank
    for (const code of COMMON_SECONDARY_CURRENCIES) {
      if (code !== currencyCode && merged.size < 3) {
        merged.add(code);
      }
    }

    return Array.from(merged);
  }, [customExchangeRates, currencyCode, incomes, expenses, transfers, assets, liabilities]);

  useEffect(() => {
    if (!visible) return;
    const initial = (currencyCode === 'USD' ? 'MMK' : 'USD') as SupportedCurrencyCode;
    setSelectedCurrency(initial);
    setDropdownOpen(false);
    setError(null);
    const rate = getExchangeRate(initial, currencyCode, customExchangeRates);
    setRateInput(formatRateForInput(rate));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, currencyCode]);

  const handleSelectCurrency = (code: string) => {
    const next = code as SupportedCurrencyCode;
    setSelectedCurrency(next);
    setError(null);
    const rate = getExchangeRate(next, currencyCode, customExchangeRates);
    setRateInput(formatRateForInput(rate));
  };

  const handleSaveRate = () => {
    const raw = rateInput.replace(/,/g, '').trim();
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(t('common.invalidAmount'));
      return;
    }
    setExchangeRate(selectedCurrency, currencyCode, parsed);
    setError(null);
    showToast(t('currency.ratesSaved'), 'success');
  };

  const handleEditRow = (code: SupportedCurrencyCode) => {
    setSelectedCurrency(code);
    setDropdownOpen(false);
    setError(null);
    const rate = getExchangeRate(code, currencyCode, customExchangeRates);
    setRateInput(formatRateForInput(rate));
  };

  const handleDeleteRow = (code: SupportedCurrencyCode) => {
    removeExchangeRate(code, currencyCode);
    showToast(t('currency.rateDeleted'), 'info');
  };

  const handleReset = () => {
    resetExchangeRates();
    showToast(t('currency.ratesReset'), 'info');
  };

  const hasCustomRate = (code: string) =>
    customExchangeRates[makeRatePairKey(code, currencyCode)] !== undefined ||
    customExchangeRates[makeRatePairKey(currencyCode, code)] !== undefined;

  return (
    <BottomSheetModal
      visible={visible}
      title={t('currency.exchangeRatesTitle')}
      onClose={() => {
        setDropdownOpen(false);
        onClose();
      }}
    >
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        {t('currency.exchangeRatesHint', { currency: currencyCode })}
      </Text>

      {/* ADD / EDIT ANY ISO 4217 CURRENCY RATE */}
      <View
        style={[
          styles.editorBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.card,
            gap: spacing.sm,
          },
        ]}
      >
        <SelectDropdown
          label={t('currency.selectCurrency')}
          value={selectedCurrency}
          options={selectableCurrencyOptions}
          searchable
          searchPlaceholder={t('profile.searchCurrency')}
          isOpen={dropdownOpen}
          onToggle={setDropdownOpen}
          onChange={handleSelectCurrency}
        />

        <FormInput
          label={t('currency.rateValueLabel', { from: selectedCurrency, to: currencyCode })}
          value={rateInput}
          onChangeText={(val) => {
            setRateInput(val);
            if (error) setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          error={error}
        />

        <PrimaryButton label={t('currency.saveRate')} onPress={handleSaveRate} />
      </View>

      {/* SAVED & ACTIVE RATES LIST */}
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
          {t('currency.savedRatesList').toUpperCase()}
        </Text>

        {listedCurrencies.map((code) => {
          const meta = getCurrencyMeta(code);
          const rate = getExchangeRate(code, currencyCode, customExchangeRates);
          const isCustom = hasCustomRate(code);
          return (
            <View
              key={code}
              style={[
                styles.rateRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: selectedCurrency === code ? colors.primary : colors.border,
                  borderRadius: radius.input,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.rowInline}>
                  <Text
                    style={[typography.body, { color: colors.textPrimary, fontWeight: '700' }]}
                  >
                    1 {code} ({meta.symbol}) = {formatRateForInput(rate)} {currencyCode}
                  </Text>
                </View>
                <View style={styles.rowInline}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {meta.name}
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor: isCustom
                          ? 'rgba(56, 217, 169, 0.14)'
                          : colors.secondaryBackground,
                        borderRadius: radius.full,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        {
                          color: isCustom ? colors.accent : colors.textMuted,
                          fontSize: 10.5,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {isCustom ? t('currency.customBadge') : t('currency.referenceBadge')}
                    </Text>
                  </View>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.edit')}
                onPress={() => handleEditRow(code)}
                style={[
                  styles.iconBtn,
                  { backgroundColor: colors.secondaryBackground, borderRadius: radius.input },
                ]}
              >
                <Pencil size={14} color={colors.primary} />
              </Pressable>

              {isCustom && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.delete')}
                  onPress={() => handleDeleteRow(code)}
                  style={[
                    styles.iconBtn,
                    { backgroundColor: colors.secondaryBackground, borderRadius: radius.input },
                  ]}
                >
                  <Trash2 size={14} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
          );
        })}
      </View>

      {Object.keys(customExchangeRates).length > 0 && (
        <PrimaryButton
          label={t('currency.resetDefaults')}
          variant="secondary"
          onPress={handleReset}
        />
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  editorBox: {
    padding: 12,
    borderWidth: 1,
  },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  rowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  iconBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
