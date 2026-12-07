import React, { useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AlertTriangle } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { IncomeType, SupportedCurrencyCode } from '@lifeguard/contracts';
import { DEFAULT_CURRENCIES } from '@lifeguard/database';
import { BrandLogo } from '../src/components/BrandLogo';
import { Card } from '../src/components/Card';
import { FormInput } from '../src/components/FormInput';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { SelectDropdown, type SelectDropdownOption } from '../src/components/SelectDropdown';
import { useFinancialStore } from '../src/store/useFinancialStore';
import { useTheme } from '../src/theme/ThemeProvider';
import { SYSTEM_INCOME_CATEGORIES } from '../src/utils/categories';
import { parseDisplayAmountToMinor } from '../src/utils/formatMoney';

const TOTAL_STEPS = 7;

const ISO_CURRENCY_OPTIONS: SelectDropdownOption[] = DEFAULT_CURRENCIES.map((c) => ({
  value: c.code,
  label: `${c.code} (${c.symbol})`,
  subtitle: c.name,
  searchText: `${c.code} ${c.name} ${c.symbol}`,
  iconName: 'coins',
  tintColor: '#FFB454',
  tintBg: 'rgba(255, 180, 84, 0.16)',
}));

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const accounts = useFinancialStore((s) => s.accounts);
  const existingDisplayName = useFinancialStore((s) => s.displayName);
  const existingCurrencyCode = useFinancialStore((s) => s.currencyCode);
  const existingHouseholdName = useFinancialStore((s) => s.householdName);
  const existingDependentsCount = useFinancialStore((s) => s.dependentsCount);
  const completeOnboarding = useFinancialStore((s) => s.completeOnboarding);
  const addIncome = useFinancialStore((s) => s.addIncome);
  const addExpense = useFinancialStore((s) => s.addExpense);
  const upsertEmergencySavings = useFinancialStore((s) => s.upsertEmergencySavings);

  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState(existingDisplayName);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [currencyCode, setCurrencyCode] = useState<SupportedCurrencyCode>(existingCurrencyCode);
  const [householdName, setHouseholdName] = useState(
    existingHouseholdName === 'My Household' ? '' : existingHouseholdName
  );
  const [dependents, setDependents] = useState(String(existingDependentsCount));
  const [incomeType, setIncomeType] = useState<IncomeType>('salary');
  const [incomeAccountId, setIncomeAccountId] = useState<string>('bank');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [essentialAmount, setEssentialAmount] = useState('');
  const [savingsAmount, setSavingsAmount] = useState('');
  const [openDropdown, setOpenDropdown] = useState<'none' | 'currency' | 'incomeType' | 'account'>(
    'none'
  );

  const incomeSourceOptions = useMemo<SelectDropdownOption[]>(
    () =>
      SYSTEM_INCOME_CATEGORIES.map((cat) => ({
        value: cat.key,
        label: t(`categories.${cat.key}`, { defaultValue: cat.key }),
        iconName: cat.iconName,
        tintColor: cat.tintColor,
        tintBg: cat.tintBg,
      })),
    [t]
  );

  const accountOptions = useMemo<SelectDropdownOption[]>(
    () =>
      accounts.map((acc) => ({
        value: acc.key,
        label: acc.label ? acc.label : t(`accounts.${acc.key}`, { defaultValue: acc.key }),
        iconName: acc.iconName,
        tintColor: acc.tintColor,
        tintBg: acc.tintBg,
      })),
    [accounts, t]
  );

  const goStep = (next: number) => {
    if (step === 3 && next > 3 && !displayName.trim()) {
      setProfileError(t('onboarding.displayNameRequired'));
      return;
    }
    setProfileError(null);
    setOpenDropdown('none');
    setStep(next);
  };

  const handleFinish = () => {
    const today = new Date().toISOString().slice(0, 10);
    completeOnboarding({
      displayName,
      countryCode: currencyCode === 'MMK' ? 'MM' : 'US',
      householdName,
      dependentsCount: Number.parseInt(dependents, 10) || 0,
      currencyCode,
    });

    const parsedIncome = parseDisplayAmountToMinor(incomeAmount, currencyCode);
    if (parsedIncome && parsedIncome > 0n) {
      addIncome({
        id: `inc-${Date.now()}`,
        name: t(`categories.${incomeType}`, { defaultValue: incomeType }),
        incomeType,
        accountId: incomeAccountId,
        amountMinor: parsedIncome,
        currencyCode,
        frequency: 'monthly',
        isActive: true,
        date: today,
      });
    }

    const parsedEssential = parseDisplayAmountToMinor(essentialAmount, currencyCode);
    if (parsedEssential && parsedEssential > 0n) {
      addExpense({
        id: `exp-${Date.now()}`,
        description: 'Monthly Essential Expenses',
        category: 'housing',
        accountId: incomeAccountId,
        expenseType: 'essential',
        amountMinor: parsedEssential,
        currencyCode,
        date: today,
      });
    }

    const parsedSavings = parseDisplayAmountToMinor(savingsAmount, currencyCode);
    if (parsedSavings && parsedSavings > 0n) {
      upsertEmergencySavings(parsedSavings);
    }

    router.replace('/(tabs)');
  };

  return (
    <ScreenContainer>
      <Text style={[typography.caption, { color: colors.accent }]}>
        {t('onboarding.stepOf', { current: step, total: TOTAL_STEPS })}
      </Text>

      {step === 1 && (
        <Card elevated style={{ gap: spacing.md }}>
          <BrandLogo variant="lockup" size={80} showTagline={false} />
          <Text style={[typography.display, { color: colors.textPrimary, textAlign: 'center' }]}>
            {t('onboarding.welcomeTitle')}
          </Text>
          <Text style={[typography.bodyLarge, { color: colors.textSecondary, textAlign: 'center' }]}>
            {t('onboarding.welcomeDesc')}
          </Text>
          <PrimaryButton label={t('onboarding.getStarted')} onPress={() => goStep(2)} />
        </Card>
      )}

      {step === 2 && (
        <View style={{ gap: spacing.md }}>
          <Text style={[typography.heading1, { color: colors.textPrimary }]}>
            {t('onboarding.introTitle')}
          </Text>
          <Card>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
              • {t('onboarding.introCard1')}
            </Text>
          </Card>
          <Card>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
              • {t('onboarding.introCard2')}
            </Text>
          </Card>
          <Card>
            <Text style={[typography.bodyLarge, { color: colors.textPrimary }]}>
              • {t('onboarding.introCard3')}
            </Text>
          </Card>
          {Platform.OS === 'web' && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 10,
                padding: spacing.md,
                borderRadius: radius.card,
                borderWidth: 1,
                borderColor: colors.warning,
                backgroundColor: 'rgba(255, 180, 84, 0.10)',
              }}
            >
              <AlertTriangle size={18} color={colors.warning} style={{ marginTop: 2 }} />
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, flex: 1, lineHeight: 20 },
                ]}
              >
                {t('security.webStorageNotice')}
              </Text>
            </View>
          )}
        </View>
      )}

      {step === 3 && (
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.heading2, { color: colors.textPrimary }]}>
            {t('onboarding.profileTitle')}
          </Text>
          <FormInput
            label={t('onboarding.displayName')}
            value={displayName}
            onChangeText={(text) => {
              setDisplayName(text);
              if (profileError && text.trim()) {
                setProfileError(null);
              }
            }}
            placeholder={t('onboarding.displayNamePlaceholder')}
            error={profileError}
          />
          <SelectDropdown
            label={t('onboarding.currency')}
            value={currencyCode}
            options={ISO_CURRENCY_OPTIONS}
            searchable
            searchPlaceholder={t('profile.searchCurrency')}
            isOpen={openDropdown === 'currency'}
            onToggle={(next) => setOpenDropdown(next ? 'currency' : 'none')}
            onChange={(code) => setCurrencyCode(code as SupportedCurrencyCode)}
          />
        </Card>
      )}

      {step === 4 && (
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.heading2, { color: colors.textPrimary }]}>
            {t('onboarding.householdTitle')}
          </Text>
          <FormInput
            label={t('onboarding.householdName')}
            value={householdName}
            onChangeText={setHouseholdName}
            placeholder="My Household"
          />
          <FormInput
            label={t('onboarding.dependents')}
            value={dependents}
            onChangeText={setDependents}
            keyboardType="number-pad"
          />
        </Card>
      )}

      {step === 5 && (
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.heading2, { color: colors.textPrimary }]}>
            {t('onboarding.incomeTitle')}
          </Text>
          <SelectDropdown
            label={t('onboarding.incomeName')}
            value={incomeType}
            options={incomeSourceOptions}
            isOpen={openDropdown === 'incomeType'}
            onToggle={(next) => setOpenDropdown(next ? 'incomeType' : 'none')}
            onChange={(val) => setIncomeType(val as IncomeType)}
          />
          <SelectDropdown
            label={t('activity.receivedInto')}
            value={incomeAccountId}
            options={accountOptions}
            isOpen={openDropdown === 'account'}
            onToggle={(next) => setOpenDropdown(next ? 'account' : 'none')}
            onChange={setIncomeAccountId}
          />
          <FormInput
            label={`${t('onboarding.incomeAmount')} (${currencyCode})`}
            value={incomeAmount}
            onChangeText={setIncomeAmount}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </Card>
      )}

      {step === 6 && (
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.heading2, { color: colors.textPrimary }]}>
            {t('onboarding.expenseTitle')}
          </Text>
          <FormInput
            label={`${t('onboarding.essentialAmount')} (${currencyCode})`}
            value={essentialAmount}
            onChangeText={setEssentialAmount}
            keyboardType="decimal-pad"
            placeholder="0"
          />
          <FormInput
            label={`${t('onboarding.savingsAmount')} (${currencyCode})`}
            value={savingsAmount}
            onChangeText={setSavingsAmount}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </Card>
      )}

      {step === 7 && (
        <Card elevated style={{ gap: spacing.md }}>
          <Text style={[typography.heading2, { color: colors.textPrimary }]}>
            {t('onboarding.privacyTitle')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            • {t('onboarding.privacyBullet1')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            • {t('onboarding.privacyBullet2')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            • {t('onboarding.privacyBullet3')}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            • {t('onboarding.privacyBullet4')}
          </Text>
          <PrimaryButton label={t('onboarding.openDashboard')} onPress={handleFinish} />
        </Card>
      )}

      {step > 1 && step < TOTAL_STEPS && (
        <View style={[styles.navRow, { gap: spacing.sm }]}>
          <PrimaryButton
            label={t('common.back')}
            variant="secondary"
            onPress={() => goStep(Math.max(1, step - 1))}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label={t('common.next')}
            onPress={() => goStep(Math.min(TOTAL_STEPS, step + 1))}
            style={{ flex: 1 }}
          />
        </View>
      )}

      {step > 3 && step < TOTAL_STEPS && (
        <PrimaryButton
          label={t('common.skip')}
          variant="ghost"
          onPress={() => goStep(TOTAL_STEPS)}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  navRow: { flexDirection: 'row' },
});
