import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Plus, Repeat, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { ExpenseType } from '@lifeguard/contracts';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateField } from '../../components/DateField';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SelectDropdown, type SelectDropdownOption } from '../../components/SelectDropdown';
import { useAppStore } from '../../store/useAppStore';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { DEFAULT_ACCOUNT_KEY } from '../../utils/accounts';
import { getDueRecurringRules, type RecurringRuleFrequency } from '../../utils/analytics';
import { parseDisplayAmountToMinor } from '../../utils/formatMoney';

export function RecurringSection() {
  const { colors, radius, resolvedScheme, spacing, typography } = useTheme();
  const { t } = useTranslation();
  const successOnText = resolvedScheme === 'dark' ? '#0D1626' : '#FFFFFF';

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const categories = useFinancialStore((s) => s.categories);
  const accounts = useFinancialStore((s) => s.accounts);
  const recurringRules = useFinancialStore((s) => s.recurringRules);
  const addRecurringRule = useFinancialStore((s) => s.addRecurringRule);
  const removeRecurringRule = useFinancialStore((s) => s.removeRecurringRule);
  const postRecurringRule = useFinancialStore((s) => s.postRecurringRule);

  const [showModal, setShowModal] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'none' | 'category' | 'account'>('none');
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [categoryKey, setCategoryKey] = useState('housing');
  const [accountId, setAccountId] = useState(DEFAULT_ACCOUNT_KEY);
  const [expenseType, setExpenseType] = useState<ExpenseType>('essential');
  const [frequency, setFrequency] = useState<RecurringRuleFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);
  const dueRules = useMemo(
    () => getDueRecurringRules(recurringRules, todayIso),
    [recurringRules, todayIso]
  );

  const categoryOptions = useMemo<SelectDropdownOption[]>(
    () =>
      categories
        .filter((c) => c.kind === kind)
        .map((c) => ({
          value: c.key,
          label: c.label ? c.label : t(`categories.${c.key}`, { defaultValue: c.key }),
          iconName: c.iconName,
          tintColor: c.tintColor,
          tintBg: c.tintBg,
        })),
    [categories, kind, t]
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

  const handleSave = () => {
    if (!title.trim()) {
      setError(t('common.requiredField'));
      return;
    }
    const minor = parseDisplayAmountToMinor(amountInput, currencyCode);
    if (!minor || minor <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(nextDueDate.trim())
      ? nextDueDate.trim()
      : todayIso;

    addRecurringRule({
      id: `rec-${Date.now()}`,
      kind,
      title: title.trim(),
      categoryKey,
      accountId,
      expenseType: kind === 'expense' ? expenseType : undefined,
      amountMinor: minor,
      currencyCode,
      frequency,
      nextDueDate: safeDate,
      isActive: true,
    });

    setTitle('');
    setAmountInput('');
    setError(null);
    setOpenDropdown('none');
    setShowModal(false);
    showToast(t('common.saved'), 'success');
  };

  return (
    <>
      <Card style={{ gap: spacing.sm }}>
        <View style={[styles.rowBetween, { flexWrap: 'wrap', rowGap: 8 }]}>
          <View style={[styles.titleRow, { flex: 1, minWidth: 160 }]}>
            <Repeat size={18} color={colors.primary} />
            <Text style={[typography.heading3, { color: colors.textPrimary, flexShrink: 1 }]}>
              {t('recurring.title')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setOpenDropdown('none');
              setShowModal(true);
            }}
            style={[
              styles.addChip,
              { backgroundColor: colors.primary, borderRadius: radius.input },
            ]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>
              {t('recurring.addRule')}
            </Text>
          </Pressable>
        </View>

        {dueRules.length > 0 && (
          <View
            style={[
              styles.dueBanner,
              {
                backgroundColor: 'rgba(255, 180, 84, 0.14)',
                borderColor: colors.warning,
                borderRadius: radius.input,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]}>
              {t('recurring.dueBanner', { count: dueRules.length })}
            </Text>
            {dueRules.map((rule) => (
              <View key={rule.id} style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                    {rule.title}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {rule.nextDueDate}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    postRecurringRule(rule.id, todayIso);
                    showToast(t('recurring.postedToast'), 'success');
                  }}
                  style={[
                    styles.postBtn,
                    { backgroundColor: colors.success, borderRadius: radius.button },
                  ]}
                >
                  <CheckCircle2 size={14} color={successOnText} />
                  <Text style={[typography.caption, { color: successOnText, fontWeight: '700' }]}>
                    {t('recurring.postNow')}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {recurringRules.length === 0 ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('recurring.empty')}
          </Text>
        ) : (
          <View style={{ gap: spacing.xs }}>
            {recurringRules.map((rule) => (
              <View
                key={rule.id}
                style={[
                  styles.ruleRow,
                  {
                    backgroundColor: colors.secondaryBackground,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                    {rule.title}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {rule.frequency === 'monthly'
                      ? t('recurring.monthly')
                      : t('recurring.weekly')}{' '}
                    • {t('recurring.nextDue')}: {rule.nextDueDate}
                  </Text>
                </View>
                <MoneyAmount
                  amountMinor={rule.kind === 'income' ? rule.amountMinor : -rule.amountMinor}
                  currencyCode={rule.currencyCode}
                  size="small"
                  showSign
                  color={rule.kind === 'income' ? colors.success : colors.textPrimary}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.delete')}
                  hitSlop={6}
                  onPress={() => setPendingDeleteId(rule.id)}
                  style={{ padding: 6 }}
                >
                  <Trash2 size={15} color={colors.textMuted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </Card>

      <BottomSheetModal
        visible={showModal}
        title={t('recurring.addRule')}
        onClose={() => setShowModal(false)}
      >
        <View style={[styles.row, { gap: spacing.xs }]}>
          {(['expense', 'income'] as const).map((k) => {
            const active = kind === k;
            return (
              <Pressable
                key={k}
                onPress={() => {
                  setKind(k);
                  setCategoryKey(k === 'income' ? 'salary' : 'housing');
                }}
                style={[
                  styles.pill,
                  {
                    borderRadius: radius.button,
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {k === 'income' ? t('activity.incomeLabel') : t('activity.expenseLabel')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FormInput
          label={t('recurring.ruleTitle')}
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Monthly Rent / Salary"
        />

        <FormInput
          label={`${t('activity.amountLabel')} (${currencyCode})`}
          value={amountInput}
          onChangeText={setAmountInput}
          keyboardType="decimal-pad"
          error={error}
        />

        <SelectDropdown
          label={t('activity.categoryLabel')}
          value={categoryKey}
          options={categoryOptions}
          isOpen={openDropdown === 'category'}
          onToggle={(next) => setOpenDropdown(next ? 'category' : 'none')}
          onChange={setCategoryKey}
        />

        <SelectDropdown
          label={t('activity.accountLabel')}
          value={accountId}
          options={accountOptions}
          isOpen={openDropdown === 'account'}
          onToggle={(next) => setOpenDropdown(next ? 'account' : 'none')}
          onChange={setAccountId}
        />

        {kind === 'expense' && (
          <View style={[styles.row, { gap: spacing.xs }]}>
            {(['essential', 'discretionary'] as const).map((et) => {
              const active = expenseType === et;
              return (
                <Pressable
                  key={et}
                  onPress={() => setExpenseType(et)}
                  style={[
                    styles.pill,
                    {
                      borderRadius: radius.button,
                      backgroundColor: active ? colors.surfaceElevated : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: active ? colors.accent : colors.textSecondary, fontWeight: '600' },
                    ]}
                  >
                    {t(`common.${et}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={[styles.row, { gap: spacing.xs }]}>
          {(['monthly', 'weekly'] as const).map((fq) => {
            const active = frequency === fq;
            return (
              <Pressable
                key={fq}
                onPress={() => setFrequency(fq)}
                style={[
                  styles.pill,
                  {
                    borderRadius: radius.button,
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {fq === 'monthly' ? t('recurring.monthly') : t('recurring.weekly')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <DateField
          label={t('recurring.nextDue')}
          value={nextDueDate}
          onChange={setNextDueDate}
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
            removeRecurringRule(pendingDeleteId);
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
  dueBanner: {
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  pill: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderWidth: 1,
  },
});
