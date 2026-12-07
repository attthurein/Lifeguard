import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus, Target, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { SupportedCurrencyCode } from '@lifeguard/contracts';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateField } from '../../components/DateField';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { SelectDropdown, type SelectDropdownOption } from '../../components/SelectDropdown';
import { useAppStore } from '../../store/useAppStore';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { parseDisplayAmountToMinor } from '../../utils/formatMoney';
import { ISO_CURRENCY_DROPDOWN_OPTIONS } from '../../utils/multiCurrency';
import {
  computeSavingsGoalProgress,
  type SavingsGoalCategory,
  type SavingsGoalItem,
} from '../../utils/planning';

const GOAL_CATEGORIES: readonly SavingsGoalCategory[] = [
  'house',
  'car',
  'education',
  'travel',
  'business',
  'other',
];

const TRACKER_ONLY_ACCOUNT = '__tracker_only__';

export function SavingsGoalsSection() {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const assets = useFinancialStore((s) => s.assets);
  const accounts = useFinancialStore((s) => s.accounts);
  const savingsGoals = useFinancialStore((s) => s.savingsGoals);
  const addSavingsGoal = useFinancialStore((s) => s.addSavingsGoal);
  const contributeToSavingsGoal = useFinancialStore((s) => s.contributeToSavingsGoal);
  const removeSavingsGoal = useFinancialStore((s) => s.removeSavingsGoal);
  const addTransfer = useFinancialStore((s) => s.addTransfer);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [contributingGoal, setContributingGoal] = useState<SavingsGoalItem | null>(null);
  const [contribInput, setContribInput] = useState('');
  const [contribSourceAccountId, setContribSourceAccountId] = useState<string>('bank');
  const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<SavingsGoalCategory>('house');
  const [goalCurrency, setGoalCurrency] = useState<SupportedCurrencyCode>(currencyCode);
  const [createDropdown, setCreateDropdown] = useState<'none' | 'category' | 'currency'>('none');
  const [targetInput, setTargetInput] = useState('');
  const [savedInput, setSavedInput] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const visibleGoals = savingsGoals.filter((g) => g.currencyCode === currencyCode);

  const totalReservedForGoalsMinor = useMemo(
    () => visibleGoals.reduce((acc, g) => acc + g.savedAmountMinor, 0n),
    [visibleGoals]
  );

  const totalLiquidMinor = useMemo(
    () =>
      assets
        .filter((a) => a.currencyCode === currencyCode && a.liquidityType === 'liquid')
        .reduce((acc, a) => acc + a.estimatedValueMinor, 0n),
    [assets, currencyCode]
  );

  const unallocatedLiquidMinor =
    totalLiquidMinor > totalReservedForGoalsMinor
      ? totalLiquidMinor - totalReservedForGoalsMinor
      : 0n;

  const sourceAccountOptions = useMemo<SelectDropdownOption[]>(
    () => [
      ...accounts.map((acc) => ({
        value: acc.key,
        label: acc.label ? acc.label : t(`accounts.${acc.key}`, { defaultValue: acc.key }),
        iconName: acc.iconName,
        tintColor: acc.tintColor,
        tintBg: acc.tintBg,
      })),
      {
        value: TRACKER_ONLY_ACCOUNT,
        label: t('goals.trackerOnlyOption'),
        iconName: 'tag',
        tintColor: colors.textMuted,
        tintBg: 'rgba(129, 148, 178, 0.16)',
      },
    ],
    [accounts, t, colors.textMuted]
  );

  const handleCreateGoal = () => {
    if (!name.trim()) {
      setError(t('common.requiredField'));
      return;
    }
    const targetMinor = parseDisplayAmountToMinor(targetInput, goalCurrency);
    if (!targetMinor || targetMinor <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }
    const savedMinor = parseDisplayAmountToMinor(savedInput || '0', goalCurrency) ?? 0n;

    addSavingsGoal({
      id: `goal-${Date.now()}`,
      name: name.trim(),
      category,
      targetAmountMinor: targetMinor,
      savedAmountMinor: savedMinor,
      currencyCode: goalCurrency,
      targetDate: targetDate.trim() || undefined,
    });

    setName('');
    setTargetInput('');
    setSavedInput('0');
    setTargetDate('');
    setCreateDropdown('none');
    setError(null);
    setShowCreateModal(false);
    showToast(t('common.saved'), 'success');
  };

  const handleContribute = () => {
    if (!contributingGoal) return;
    const delta = parseDisplayAmountToMinor(contribInput, currencyCode);
    if (!delta || delta <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }
    contributeToSavingsGoal(contributingGoal.id, delta);

    const logTransfer = contribSourceAccountId !== TRACKER_ONLY_ACCOUNT;
    if (logTransfer) {
      const today = new Date().toISOString().slice(0, 10);
      addTransfer({
        id: `tr-goal-${Date.now()}`,
        fromAccountId: contribSourceAccountId,
        toAccountId: contribSourceAccountId === 'bank' ? 'bank' : 'bank',
        amountMinor: delta,
        currencyCode,
        note: `${t('goals.transferNotePrefix')}: ${contributingGoal.name}`,
        date: today,
      });
    }

    setContributingGoal(null);
    setContribInput('');
    setSourceDropdownOpen(false);
    setError(null);
    showToast(
      logTransfer ? t('goals.topUpWithTransferSuccess') : t('common.saved'),
      'success'
    );
  };

  return (
    <>
      <Card style={{ gap: spacing.sm }}>
        <View style={[styles.rowBetween, { flexWrap: 'wrap', rowGap: 8 }]}>
          <View style={[styles.titleRow, { flex: 1, minWidth: 160 }]}>
            <Target size={18} color={colors.primary} />
            <Text style={[typography.heading3, { color: colors.textPrimary, flexShrink: 1 }]}>
              {t('goals.title')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setGoalCurrency(currencyCode);
              setCreateDropdown('none');
              setShowCreateModal(true);
            }}
            style={[
              styles.addChip,
              { backgroundColor: colors.primary, borderRadius: radius.button },
            ]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>
              {t('goals.addGoal')}
            </Text>
          </Pressable>
        </View>

        {visibleGoals.length > 0 && (
          <View style={{ gap: 6 }}>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <View
                style={[
                  styles.earmarkBox,
                  {
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                  },
                ]}
              >
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {t('goals.reservedForGoals')}
                </Text>
                <MoneyAmount
                  amountMinor={totalReservedForGoalsMinor}
                  currencyCode={currencyCode}
                  size="small"
                  color={colors.primary}
                />
              </View>
              <View
                style={[
                  styles.earmarkBox,
                  {
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                  },
                ]}
              >
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {t('goals.unallocatedLiquid')}
                </Text>
                <MoneyAmount
                  amountMinor={unallocatedLiquidMinor}
                  currencyCode={currencyCode}
                  size="small"
                  color={colors.success}
                />
              </View>
            </View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('goals.earmarkHint')}
            </Text>
          </View>
        )}

        {visibleGoals.length === 0 ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('goals.empty')}
          </Text>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {visibleGoals.map((goal) => {
              const prog = computeSavingsGoalProgress(goal);
              const tone = prog.isCompleted ? 'success' : 'accent';
              return (
                <View
                  key={goal.id}
                  style={[
                    styles.goalCard,
                    {
                      backgroundColor: colors.secondaryBackground,
                      borderColor: prog.isCompleted ? colors.success : colors.border,
                      borderRadius: radius.input,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '600' }]}
                      >
                        {goal.name}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>
                        {t(`goals.cat_${goal.category}`)}
                        {goal.targetDate ? ` • ${goal.targetDate}` : ''}
                      </Text>
                    </View>
                    <View style={styles.rightActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          setError(null);
                          setContribInput('');
                          setContributingGoal(goal);
                        }}
                        style={[
                          styles.topUpBtn,
                          { backgroundColor: colors.surface, borderColor: colors.primary, borderRadius: radius.button },
                        ]}
                      >
                        <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                          + {t('goals.addSavings')}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('common.delete')}
                        hitSlop={6}
                        onPress={() => setPendingDeleteId(goal.id)}
                        style={{ padding: 6 }}
                      >
                        <Trash2 size={15} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <ProgressBar percent={prog.progressPct} tone={tone} />

                  <View style={styles.rowBetween}>
                    <MoneyAmount
                      amountMinor={goal.savedAmountMinor}
                      currencyCode={goal.currencyCode}
                      size="small"
                      color={colors.success}
                    />
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {prog.progressPct}% •{' '}
                      <MoneyAmount
                        amountMinor={goal.targetAmountMinor}
                        currencyCode={goal.currencyCode}
                        size="small"
                        color={colors.textSecondary}
                      />
                    </Text>
                  </View>

                  {prog.requiredMonthlyMinor !== null && prog.requiredMonthlyMinor > 0n && (
                    <Text style={[typography.caption, { color: colors.accent }]}>
                      {t('goals.monthlyNeeded')}:{' '}
                      <MoneyAmount
                        amountMinor={prog.requiredMonthlyMinor}
                        currencyCode={goal.currencyCode}
                        size="small"
                        color={colors.accent}
                      />
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </Card>

      {/* CREATE SAVINGS GOAL MODAL */}
      <BottomSheetModal
        visible={showCreateModal}
        title={t('goals.addGoal')}
        onClose={() => {
          setCreateDropdown('none');
          setShowCreateModal(false);
        }}
      >
        <FormInput
          label={t('goals.goalName')}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Home Downpayment"
        />

        <SelectDropdown
          label={t('activity.categoryLabel')}
          value={category}
          options={GOAL_CATEGORIES.map((cat) => ({
            value: cat,
            label: t(`goals.cat_${cat}`),
            iconName:
              cat === 'house'
                ? 'home'
                : cat === 'car'
                  ? 'car'
                  : cat === 'education'
                    ? 'graduation-cap'
                    : cat === 'business'
                      ? 'briefcase'
                      : 'tag',
            tintColor: colors.primary,
            tintBg: 'rgba(79, 139, 255, 0.14)',
          }))}
          isOpen={createDropdown === 'category'}
          onToggle={(next) => setCreateDropdown(next ? 'category' : 'none')}
          onChange={(val) => setCategory(val as SavingsGoalCategory)}
        />

        <SelectDropdown
          label={t('currency.selectCurrency')}
          value={goalCurrency}
          options={ISO_CURRENCY_DROPDOWN_OPTIONS}
          searchable
          searchPlaceholder={t('profile.searchCurrency')}
          isOpen={createDropdown === 'currency'}
          onToggle={(next) => setCreateDropdown(next ? 'currency' : 'none')}
          onChange={(val) => setGoalCurrency(val as SupportedCurrencyCode)}
        />

        <FormInput
          label={`${t('goals.targetAmount')} (${goalCurrency})`}
          value={targetInput}
          onChangeText={setTargetInput}
          keyboardType="decimal-pad"
          error={error}
        />
        <FormInput
          label={`${t('goals.initialSaved')} (${goalCurrency})`}
          value={savedInput}
          onChangeText={setSavedInput}
          keyboardType="decimal-pad"
        />
        <DateField
          label={t('goals.targetDate')}
          value={targetDate}
          onChange={setTargetDate}
        />
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={() => {
              setCreateDropdown('none');
              setShowCreateModal(false);
            }}
            style={{ flex: 1 }}
          />
          <PrimaryButton label={t('common.save')} onPress={handleCreateGoal} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>

      {/* QUICK CONTRIBUTION MODAL */}
      <BottomSheetModal
        visible={contributingGoal !== null}
        title={contributingGoal ? `${t('goals.addSavings')}: ${contributingGoal.name}` : ''}
        onClose={() => {
          setSourceDropdownOpen(false);
          setContributingGoal(null);
        }}
      >
        <SelectDropdown
          label={t('goals.sourceAccount')}
          value={contribSourceAccountId}
          options={sourceAccountOptions}
          isOpen={sourceDropdownOpen}
          onToggle={setSourceDropdownOpen}
          onChange={setContribSourceAccountId}
        />
        <FormInput
          label={`${t('activity.amountLabel')} (${currencyCode})`}
          value={contribInput}
          onChangeText={setContribInput}
          keyboardType="decimal-pad"
          error={error}
        />
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={() => {
              setSourceDropdownOpen(false);
              setContributingGoal(null);
            }}
            style={{ flex: 1 }}
          />
          <PrimaryButton label={t('common.save')} onPress={handleContribute} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>

      <ConfirmDialog
        visible={pendingDeleteId !== null}
        title={t('common.confirmDeleteTitle')}
        message={t('common.confirmDeleteMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => {
          if (pendingDeleteId) {
            removeSavingsGoal(pendingDeleteId);
            showToast(t('common.deleted'), 'info');
          }
          setPendingDeleteId(null);
        }}
        onCancel={() => setPendingDeleteId(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  goalCard: {
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  earmarkBox: {
    flex: 1,
    padding: 10,
    borderWidth: 1,
    gap: 4,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topUpBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
});
