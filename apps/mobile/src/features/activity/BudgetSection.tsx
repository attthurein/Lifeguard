import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PieChart, Plus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { Card } from '../../components/Card';
import { CategoryIcon } from '../../components/CategoryIcon';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { SelectDropdown, type SelectDropdownOption } from '../../components/SelectDropdown';
import { useAppStore } from '../../store/useAppStore';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { computeBudgetStatuses } from '../../utils/analytics';
import { parseDisplayAmountToMinor } from '../../utils/formatMoney';

interface BudgetSectionProps {
  monthKey: string;
  periodLabel: string;
}

export function BudgetSection({ monthKey, periodLabel }: BudgetSectionProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const budgets = useFinancialStore((s) => s.budgets);
  const expenses = useFinancialStore((s) => s.expenses);
  const categories = useFinancialStore((s) => s.categories);
  const upsertBudget = useFinancialStore((s) => s.upsertBudget);
  const removeBudget = useFinancialStore((s) => s.removeBudget);

  const [showModal, setShowModal] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [selectedCatKey, setSelectedCatKey] = useState('food');
  const [limitInput, setLimitInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.kind === 'expense'),
    [categories]
  );

  const categoryOptions = useMemo<SelectDropdownOption[]>(
    () =>
      expenseCategories.map((cat) => ({
        value: cat.key,
        label: cat.label ? cat.label : t(`categories.${cat.key}`, { defaultValue: cat.key }),
        iconName: cat.iconName,
        tintColor: cat.tintColor,
        tintBg: cat.tintBg,
      })),
    [expenseCategories, t]
  );

  const statuses = useMemo(
    () => computeBudgetStatuses(budgets, expenses, currencyCode, monthKey),
    [budgets, expenses, currencyCode, monthKey]
  );

  const handleSave = () => {
    const minor = parseDisplayAmountToMinor(limitInput, currencyCode);
    if (!minor || minor <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }
    upsertBudget({
      id: `bud-${selectedCatKey}-${currencyCode}`,
      categoryKey: selectedCatKey,
      limitMinor: minor,
      currencyCode,
    });
    setLimitInput('');
    setError(null);
    setCatDropdownOpen(false);
    setShowModal(false);
    showToast(t('common.saved'), 'success');
  };

  return (
    <>
      <Card style={{ gap: spacing.sm }}>
        <View style={[styles.rowBetween, { flexWrap: 'wrap', rowGap: 8 }]}>
          <View style={[styles.titleRow, { flex: 1, minWidth: 160 }]}>
            <PieChart size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>
                {t('budgets.title')}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>{periodLabel}</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setLimitInput('');
              setCatDropdownOpen(false);
              setShowModal(true);
            }}
            style={[
              styles.addChip,
              { backgroundColor: colors.primary, borderRadius: radius.input },
            ]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>
              {t('budgets.setBudget')}
            </Text>
          </Pressable>
        </View>

        {statuses.length === 0 ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('budgets.empty')}
          </Text>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {statuses.map(({ budget, spentMinor, remainingMinor, usagePct, status }) => {
              const cat = expenseCategories.find((c) => c.key === budget.categoryKey);
              const label = cat?.label
                ? cat.label
                : t(`categories.${budget.categoryKey}`, { defaultValue: budget.categoryKey });
              const tone =
                status === 'exceeded' ? 'critical' : status === 'warning' ? 'warning' : 'accent';
              const badgeColor =
                status === 'exceeded'
                  ? colors.critical
                  : status === 'warning'
                    ? colors.warning
                    : colors.accent;

              return (
                <View
                  key={budget.id}
                  style={[
                    styles.budgetCard,
                    {
                      backgroundColor: colors.secondaryBackground,
                      borderColor: status === 'safe' ? colors.border : badgeColor,
                      borderRadius: radius.input,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.catLeft}>
                      <View
                        style={[
                          styles.iconBox,
                          {
                            backgroundColor: cat?.tintBg ?? 'rgba(115, 169, 255, 0.16)',
                            borderRadius: radius.full,
                          },
                        ]}
                      >
                        <CategoryIcon
                          name={cat?.iconName ?? 'tag'}
                          color={cat?.tintColor ?? colors.primary}
                          size={14}
                        />
                      </View>
                      <Text
                        style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}
                      >
                        {label}
                      </Text>
                    </View>

                    <View style={styles.rightActions}>
                      <Text style={[typography.caption, { color: badgeColor, fontWeight: '700' }]}>
                        {usagePct}%
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('common.delete')}
                        hitSlop={6}
                        onPress={() => setPendingDeleteId(budget.id)}
                        style={{ padding: 6 }}
                      >
                        <Trash2 size={15} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <ProgressBar percent={Math.min(100, usagePct)} tone={tone} />

                  <View style={styles.rowBetween}>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {t('budgets.spent')}:{' '}
                      <MoneyAmount
                        amountMinor={spentMinor}
                        currencyCode={currencyCode}
                        size="small"
                        color={badgeColor}
                      />
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {remainingMinor >= 0n ? t('budgets.remaining') : t('budgets.overBy')}:{' '}
                      <MoneyAmount
                        amountMinor={remainingMinor >= 0n ? remainingMinor : -remainingMinor}
                        currencyCode={currencyCode}
                        size="small"
                        color={remainingMinor >= 0n ? colors.textPrimary : colors.critical}
                      />
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      <BottomSheetModal
        visible={showModal}
        title={t('budgets.setBudget')}
        onClose={() => setShowModal(false)}
      >
        <SelectDropdown
          label={t('activity.categoryLabel')}
          value={selectedCatKey}
          options={categoryOptions}
          isOpen={catDropdownOpen}
          onToggle={setCatDropdownOpen}
          onChange={setSelectedCatKey}
        />
        <FormInput
          label={`${t('budgets.monthlyLimit')} (${currencyCode})`}
          value={limitInput}
          onChangeText={setLimitInput}
          keyboardType="decimal-pad"
          error={error}
        />
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={() => setShowModal(false)}
            style={{ flex: 1 }}
          />
          <PrimaryButton label={t('common.save')} onPress={handleSave} style={{ flex: 1 }} />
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
            removeBudget(pendingDeleteId);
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
    flex: 1,
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  budgetCard: {
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBox: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
