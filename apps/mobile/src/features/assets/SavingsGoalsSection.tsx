import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus, Target, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateField } from '../../components/DateField';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { useAppStore } from '../../store/useAppStore';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { parseDisplayAmountToMinor } from '../../utils/formatMoney';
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

export function SavingsGoalsSection() {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const savingsGoals = useFinancialStore((s) => s.savingsGoals);
  const addSavingsGoal = useFinancialStore((s) => s.addSavingsGoal);
  const contributeToSavingsGoal = useFinancialStore((s) => s.contributeToSavingsGoal);
  const removeSavingsGoal = useFinancialStore((s) => s.removeSavingsGoal);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [contributingGoal, setContributingGoal] = useState<SavingsGoalItem | null>(null);
  const [contribInput, setContribInput] = useState('');

  const [name, setName] = useState('');
  const [category, setCategory] = useState<SavingsGoalCategory>('house');
  const [targetInput, setTargetInput] = useState('');
  const [savedInput, setSavedInput] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const visibleGoals = savingsGoals.filter((g) => g.currencyCode === currencyCode);

  const handleCreateGoal = () => {
    if (!name.trim()) {
      setError(t('common.requiredField'));
      return;
    }
    const targetMinor = parseDisplayAmountToMinor(targetInput, currencyCode);
    if (!targetMinor || targetMinor <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }
    const savedMinor = parseDisplayAmountToMinor(savedInput || '0', currencyCode) ?? 0n;

    addSavingsGoal({
      id: `goal-${Date.now()}`,
      name: name.trim(),
      category,
      targetAmountMinor: targetMinor,
      savedAmountMinor: savedMinor,
      currencyCode,
      targetDate: targetDate.trim() || undefined,
    });

    setName('');
    setTargetInput('');
    setSavedInput('0');
    setTargetDate('');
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
    setContributingGoal(null);
    setContribInput('');
    setError(null);
    showToast(t('common.saved'), 'success');
  };

  return (
    <>
      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <View style={styles.titleRow}>
            <Target size={18} color={colors.primary} />
            <Text style={[typography.heading3, { color: colors.textPrimary }]}>
              {t('goals.title')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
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
        onClose={() => setShowCreateModal(false)}
      >
        <FormInput
          label={t('goals.goalName')}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Home Downpayment"
        />

        <View style={[styles.wrapRow, { gap: spacing.xs }]}>
          {GOAL_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[
                  styles.catPill,
                  {
                    borderRadius: radius.full,
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '600' },
                  ]}
                >
                  {t(`goals.cat_${cat}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FormInput
          label={`${t('goals.targetAmount')} (${currencyCode})`}
          value={targetInput}
          onChangeText={setTargetInput}
          keyboardType="decimal-pad"
          error={error}
        />
        <FormInput
          label={`${t('goals.initialSaved')} (${currencyCode})`}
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
            onPress={() => setShowCreateModal(false)}
            style={{ flex: 1 }}
          />
          <PrimaryButton label={t('common.save')} onPress={handleCreateGoal} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>

      {/* QUICK CONTRIBUTION MODAL */}
      <BottomSheetModal
        visible={contributingGoal !== null}
        title={contributingGoal ? `${t('goals.addSavings')}: ${contributingGoal.name}` : ''}
        onClose={() => setContributingGoal(null)}
      >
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
            onPress={() => setContributingGoal(null)}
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
