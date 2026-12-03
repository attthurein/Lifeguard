import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ShieldCheck, SlidersHorizontal } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { Card } from '../../components/Card';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import type { FinancialSnapshot } from '../../services/financialSnapshot';
import { useAppStore } from '../../store/useAppStore';
import { useFinancialStore } from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { minorAmountToInputString, parseDisplayAmountToMinor } from '../../utils/formatMoney';

const TARGET_MONTH_PRESETS = [3, 6, 9, 12] as const;

function getCoverageStatus(coverageMonths: string | null): {
  labelKey: string;
  tone: 'critical' | 'warning' | 'accent' | 'success';
} {
  if (coverageMonths === null) {
    return { labelKey: 'home.statusSetup', tone: 'accent' };
  }
  const num = Number.parseFloat(coverageMonths);
  if (num < 1) return { labelKey: 'protection.statusCritical', tone: 'critical' };
  if (num < 3) return { labelKey: 'protection.statusLow', tone: 'warning' };
  if (num < 6) return { labelKey: 'protection.statusModerate', tone: 'warning' };
  if (num < 9) return { labelKey: 'protection.statusGood', tone: 'accent' };
  return { labelKey: 'protection.statusExcellent', tone: 'success' };
}

interface EmergencyFundViewProps {
  snapshot: FinancialSnapshot;
}

export function EmergencyFundView({ snapshot }: EmergencyFundViewProps) {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const emergencyTargetMonths = useFinancialStore((s) => s.emergencyTargetMonths);
  const setEmergencyTargetMonths = useFinancialStore((s) => s.setEmergencyTargetMonths);
  const upsertEmergencySavings = useFinancialStore((s) => s.upsertEmergencySavings);

  const ef = snapshot.emergencyFund;
  const [showEditModal, setShowEditModal] = useState(false);
  const [savingsInput, setSavingsInput] = useState(() =>
    minorAmountToInputString(ef.availableSavingsMinor, currencyCode)
  );
  const [customTargetInput, setCustomTargetInput] = useState(String(emergencyTargetMonths));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSavingsInput(minorAmountToInputString(ef.availableSavingsMinor, currencyCode));
  }, [ef.availableSavingsMinor, currencyCode]);

  useEffect(() => {
    setCustomTargetInput(String(emergencyTargetMonths));
  }, [emergencyTargetMonths]);

  const status = getCoverageStatus(ef.coverageMonths);
  const statusColor =
    status.tone === 'success'
      ? colors.success
      : status.tone === 'warning'
        ? colors.warning
        : status.tone === 'critical'
          ? colors.critical
          : colors.accent;

  const exactPct =
    ef.targetAmountMinor > 0n
      ? Math.min(100, Number((ef.availableSavingsMinor * 10000n) / ef.targetAmountMinor) / 100)
      : 0;

  const openEditModal = () => {
    setSavingsInput(minorAmountToInputString(ef.availableSavingsMinor, currencyCode));
    setCustomTargetInput(String(emergencyTargetMonths));
    setError(null);
    setShowEditModal(true);
  };

  const handleSaveModal = () => {
    const minor = parseDisplayAmountToMinor(savingsInput, currencyCode);
    if (minor === null || minor < 0n) {
      setError(t('common.invalidAmount'));
      return;
    }
    const parsedMonths = Number.parseInt(customTargetInput, 10);
    if (!Number.isNaN(parsedMonths) && parsedMonths >= 1 && parsedMonths <= 36) {
      setEmergencyTargetMonths(parsedMonths);
    }
    upsertEmergencySavings(minor);
    setError(null);
    setShowEditModal(false);
    showToast(t('common.saved'), 'success');
  };

  return (
    <>
      {/* HERO OVERVIEW CARD */}
      <Card elevated style={{ gap: spacing.md }}>
        <View style={styles.rowBetween}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: statusColor,
                borderRadius: radius.full,
              },
            ]}
          >
            <ShieldCheck size={14} color={statusColor} />
            <Text style={[typography.caption, { color: statusColor, fontWeight: '700' }]}>
              {t(status.labelKey)}
            </Text>
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
            {exactPct.toFixed(1)}%
          </Text>
        </View>

        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('home.coverageLabel')}
            </Text>
            <Text style={[typography.display, { color: colors.textPrimary }]}>
              {ef.coverageMonths !== null ? `${ef.coverageMonths} ${t('common.months')}` : '—'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={openEditModal}
            style={[
              styles.adjustChipBtn,
              { backgroundColor: colors.primary, borderRadius: radius.button },
            ]}
          >
            <SlidersHorizontal size={15} color="#FFFFFF" />
            <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>
              {t('protection.adjustInputsShort')}
            </Text>
          </Pressable>
        </View>

        <ProgressBar percent={ef.progressPct ?? 0} tone={status.tone} />

        <View style={[styles.metricGrid, { gap: spacing.sm }]}>
          <View
            style={[
              styles.metricBox,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.input,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.currentSavings')}
            </Text>
            <MoneyAmount
              amountMinor={ef.availableSavingsMinor}
              currencyCode={currencyCode}
              size="small"
              color={colors.success}
            />
          </View>
          <View
            style={[
              styles.metricBox,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.input,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.essentialExpenses')}
            </Text>
            <MoneyAmount
              amountMinor={snapshot.cashflow.monthlyEssentialExpensesMinor}
              currencyCode={currencyCode}
              size="small"
            />
          </View>
          <View
            style={[
              styles.metricBox,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.input,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.targetAmount')}
            </Text>
            <MoneyAmount
              amountMinor={ef.targetAmountMinor}
              currencyCode={currencyCode}
              size="small"
            />
          </View>
          <View
            style={[
              styles.metricBox,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.input,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.remainingGap')}
            </Text>
            <MoneyAmount
              amountMinor={ef.fundingGapMinor}
              currencyCode={currencyCode}
              size="small"
              color={ef.fundingGapMinor > 0n ? colors.warning : colors.success}
            />
          </View>
        </View>

        <PrimaryButton label={t('protection.updateSavingsAndGoal')} onPress={openEditModal} />
      </Card>

      {/* QUICK TARGET DURATION PRESETS (1-TAP LIVE UPDATE) */}
      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.heading3, { color: colors.textPrimary }]}>
            {t('protection.targetMonths')}
          </Text>
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
            {emergencyTargetMonths} {t('common.months')}
          </Text>
        </View>
        <View style={[styles.row, { gap: spacing.xs }]}>
          {TARGET_MONTH_PRESETS.map((months) => {
            const active = emergencyTargetMonths === months;
            return (
              <Pressable
                key={months}
                accessibilityRole="button"
                onPress={() => setEmergencyTargetMonths(months)}
                style={[
                  styles.pill,
                  {
                    minHeight: layout.minTouchTarget,
                    borderRadius: radius.button,
                    backgroundColor: active ? colors.primary : colors.secondaryBackground,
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
                  {months} {t('common.months')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* CALCULATION TRANSPARENCY */}
      <Card style={{ gap: spacing.xs }}>
        <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
          {t('protection.assumptionsTitle')}
        </Text>
        {ef.assumptions.map((line) => (
          <Text key={line} style={[typography.caption, { color: colors.textMuted }]}>
            • {line}
          </Text>
        ))}
      </Card>

      {/* UPDATE SAVINGS & CUSTOM GOAL MODAL (MATCHES SIMULATOR / INSURANCE) */}
      <BottomSheetModal
        visible={showEditModal}
        title={t('protection.updateSavingsAndGoal')}
        onClose={() => setShowEditModal(false)}
      >
        <FormInput
          label={`${t('protection.updateSavings')} (${currencyCode})`}
          value={savingsInput}
          onChangeText={setSavingsInput}
          keyboardType="decimal-pad"
          error={error}
        />
        <FormInput
          label={t('protection.customTargetMonths')}
          value={customTargetInput}
          onChangeText={setCustomTargetInput}
          keyboardType="number-pad"
          placeholder="6"
        />
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={() => setShowEditModal(false)}
            style={{ flex: 1 }}
          />
          <PrimaryButton label={t('common.save')} onPress={handleSaveModal} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
  },
  adjustChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metricBox: {
    width: '47%',
    flexGrow: 1,
    padding: 12,
    borderWidth: 1,
    gap: 4,
  },
  pill: {
    flex: 1,
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 6,
  },
});
