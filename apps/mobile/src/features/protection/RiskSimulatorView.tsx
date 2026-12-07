import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Briefcase,
  Eye,
  HeartPulse,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { runRiskSimulation } from '@lifeguard/calculations';
import type { ScenarioType } from '@lifeguard/contracts';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { PrimaryButton } from '../../components/PrimaryButton';
import type { FinancialSnapshot } from '../../services/financialSnapshot';
import { useAppStore } from '../../store/useAppStore';
import {
  useFinancialStore,
  type SavedScenarioSnapshot,
} from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { parseDisplayAmountToMinor } from '../../utils/formatMoney';

interface ScenarioPreset {
  type: ScenarioType;
  labelKey: string;
  descKey: string;
  defaultReduction: number;
  defaultDuration: number;
  defaultOneTime: string;
}

const SCENARIO_PRESETS: readonly ScenarioPreset[] = [
  {
    type: 'job_loss',
    labelKey: 'protection.scenarioJobLoss',
    descKey: 'protection.scenarioJobLossDesc',
    defaultReduction: 100,
    defaultDuration: 6,
    defaultOneTime: '0',
  },
  {
    type: 'medical_emergency',
    labelKey: 'protection.scenarioMedical',
    descKey: 'protection.scenarioMedicalDesc',
    defaultReduction: 50,
    defaultDuration: 4,
    defaultOneTime: '1500000',
  },
  {
    type: 'breadwinner_loss',
    labelKey: 'protection.scenarioBreadwinner',
    descKey: 'protection.scenarioBreadwinnerDesc',
    defaultReduction: 100,
    defaultDuration: 12,
    defaultOneTime: '500000',
  },
  {
    type: 'income_reduction',
    labelKey: 'protection.scenarioReduced',
    descKey: 'protection.scenarioReducedDesc',
    defaultReduction: 40,
    defaultDuration: 6,
    defaultOneTime: '0',
  },
];

const REDUCTION_STEPS = [25, 50, 75, 100] as const;

interface RiskSimulatorViewProps {
  snapshot: FinancialSnapshot;
}

export function RiskSimulatorView({ snapshot }: RiskSimulatorViewProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const savedScenarios = useFinancialStore((s) => s.savedScenarios);
  const saveScenarioSnapshot = useFinancialStore((s) => s.saveScenarioSnapshot);
  const removeScenarioSnapshot = useFinancialStore((s) => s.removeScenarioSnapshot);

  const [scenarioType, setScenarioType] = useState<ScenarioType>('job_loss');
  const [reductionPctInput, setReductionPctInput] = useState('100');
  const [durationInput, setDurationInput] = useState('6');
  const [oneTimeCostInput, setOneTimeCostInput] = useState('0');
  const [protectionPayoutInput, setProtectionPayoutInput] = useState('0');

  const [showInputsModal, setShowInputsModal] = useState(false);
  const [viewingSnapshot, setViewingSnapshot] = useState<SavedScenarioSnapshot | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const parsedPct = Math.min(100, Math.max(0, Number.parseInt(reductionPctInput, 10) || 0));
  const parsedDuration = Math.min(36, Math.max(1, Number.parseInt(durationInput, 10) || 1));
  const parsedOneTimeMinor = parseDisplayAmountToMinor(oneTimeCostInput || '0', currencyCode) ?? 0n;
  const parsedPayoutMinor =
    parseDisplayAmountToMinor(protectionPayoutInput || '0', currencyCode) ?? 0n;

  const simulation = useMemo(() => {
    return runRiskSimulation({
      scenarioType,
      currencyCode,
      baselineMonthlyIncomeMinor: snapshot.cashflow.monthlyIncomeMinor,
      monthlyHouseholdExpensesMinor: snapshot.cashflow.monthlyEssentialExpensesMinor,
      availableLiquidSavingsMinor: snapshot.assets.liquidMinor,
      incomeReductionPct: parsedPct,
      durationMonths: parsedDuration,
      oneTimeCostMinor: parsedOneTimeMinor,
      userEnteredProtectionCoverageMinor: parsedPayoutMinor,
    });
  }, [
    scenarioType,
    currencyCode,
    snapshot,
    parsedPct,
    parsedDuration,
    parsedOneTimeMinor,
    parsedPayoutMinor,
  ]);

  const exhaustionMonth = useMemo(() => {
    const firstEmpty = simulation.depletionTimeline.find((pt) => pt.remainingSavingsMinor === 0n);
    return firstEmpty ? firstEmpty.month : null;
  }, [simulation.depletionTimeline]);

  const runwayToneColor =
    simulation.estimatedRunwayMonths === 'sustainable' || simulation.fundingGapMinor === 0n
      ? colors.success
      : simulation.estimatedRunwayMonths === '0.0'
        ? colors.critical
        : colors.warning;

  const activePreset =
    SCENARIO_PRESETS.find((p) => p.type === scenarioType) ?? SCENARIO_PRESETS[0]!;

  const selectPreset = (preset: ScenarioPreset) => {
    setScenarioType(preset.type);
    setReductionPctInput(String(preset.defaultReduction));
    setDurationInput(String(preset.defaultDuration));
    setOneTimeCostInput(preset.defaultOneTime);
  };

  const renderScenarioIcon = (type: ScenarioType, active: boolean) => {
    const c = active ? '#FFFFFF' : colors.primary;
    switch (type) {
      case 'job_loss':
        return <Briefcase size={15} color={c} />;
      case 'medical_emergency':
        return <HeartPulse size={15} color={active ? '#FFFFFF' : colors.critical} />;
      case 'breadwinner_loss':
        return <ShieldAlert size={15} color={active ? '#FFFFFF' : colors.warning} />;
      default:
        return <TrendingDown size={15} color={c} />;
    }
  };

  const scenarioLabel = (type: ScenarioType) => {
    const found = SCENARIO_PRESETS.find((p) => p.type === type);
    return found ? t(found.labelKey) : type;
  };

  const handleSaveSnapshot = () => {
    saveScenarioSnapshot({
      id: `scen-${Date.now()}`,
      scenarioType,
      savedAt: new Date().toISOString().slice(0, 10),
      durationMonths: parsedDuration,
      incomeReductionPct: parsedPct,
      estimatedRunwayMonths: simulation.estimatedRunwayMonths,
      fundingGapMinor: simulation.fundingGapMinor,
      monthlyDeficitMinor: simulation.monthlyDeficitMinor,
      oneTimeCostMinor: parsedOneTimeMinor,
      protectionPayoutMinor: parsedPayoutMinor,
      currencyCode,
    });
    showToast(t('common.saved'), 'success');
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1]!, id];
      return [...prev, id];
    });
  };

  const comparedItems = savedScenarios.filter((s) => compareIds.includes(s.id));

  return (
    <>
      {/* 2x2 SCENARIO PRESET GRID (ZERO HORIZONTAL CUTOFF) */}
      <View style={[styles.presetGrid, { gap: spacing.xs }]}>
        {SCENARIO_PRESETS.map((preset) => {
          const active = scenarioType === preset.type;
          return (
            <Pressable
              key={preset.type}
              accessibilityRole="button"
              onPress={() => selectPreset(preset)}
              style={[
                styles.presetChip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                  borderRadius: radius.button,
                },
              ]}
            >
              {renderScenarioIcon(preset.type, active)}
              <Text
                style={[
                  typography.caption,
                  { flex: 1, color: active ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                ]}
                numberOfLines={1}
              >
                {t(preset.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* FINANCIAL RUNWAY RESULT CARD (IMMEDIATELY VISIBLE AT TOP!) */}
      <Card elevated style={{ gap: spacing.sm, borderColor: runwayToneColor }}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: runwayToneColor, fontWeight: '700' }]}>
              {t('protection.estimatedRunway').toUpperCase()}
            </Text>
            <Text style={[typography.display, { color: runwayToneColor }]}>
              {simulation.estimatedRunwayMonths === 'sustainable'
                ? t('protection.sustainable')
                : `${simulation.estimatedRunwayMonths} ${t('common.months')}`}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowInputsModal(true)}
            style={[
              styles.adjustChipBtn,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.button,
              },
            ]}
          >
            <SlidersHorizontal size={15} color="#FFFFFF" />
            <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>
              {t('protection.adjustInputsShort')}
            </Text>
          </Pressable>
        </View>

        {/* ACTIVE PARAMETER SUMMARY PILLS (TAP TO ADJUST IN MODAL) */}
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowInputsModal(true)}
          style={[
            styles.paramSummaryRow,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: colors.border,
              borderRadius: radius.input,
            },
          ]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
              {t(activePreset.labelKey)} • -{parsedPct}% • {parsedDuration} {t('common.months')}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t(activePreset.descKey)}
            </Text>
          </View>
        </Pressable>

        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('protection.monthlyDeficit')}
          </Text>
          <MoneyAmount
            amountMinor={simulation.monthlyDeficitMinor}
            currencyCode={currencyCode}
            size="small"
            color={simulation.monthlyDeficitMinor > 0n ? colors.critical : colors.success}
          />
        </View>
        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('protection.currentSavings')}
          </Text>
          <MoneyAmount
            amountMinor={snapshot.assets.liquidMinor}
            currencyCode={currencyCode}
            size="small"
          />
        </View>
        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('protection.oneTimeCost')}
          </Text>
          <MoneyAmount amountMinor={parsedOneTimeMinor} currencyCode={currencyCode} size="small" />
        </View>
        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('protection.protectionPayout')}
          </Text>
          <MoneyAmount amountMinor={parsedPayoutMinor} currencyCode={currencyCode} size="small" />
        </View>
        <View
          style={[
            styles.rowBetween,
            { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.xs },
          ]}
        >
          <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '700' }]}>
            {t('protection.scenarioFundingGap')}
          </Text>
          <MoneyAmount
            amountMinor={simulation.fundingGapMinor}
            currencyCode={currencyCode}
            size="small"
            color={simulation.fundingGapMinor > 0n ? colors.critical : colors.success}
          />
        </View>

        {/* MONTHLY SAVINGS RUNWAY TIMELINE */}
        {simulation.depletionTimeline.length > 0 && (
          <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
            <View style={[styles.rowBetween, { flexWrap: 'wrap', rowGap: 4 }]}>
              <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '600', flexShrink: 1 }]}>
                {t('protection.depletionTimeline')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: colors.success }]} />
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {t('protection.legendCovered')}
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: colors.critical }]} />
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {t('protection.legendExhausted')}
                  </Text>
                </View>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 64 }}>
              {simulation.depletionTimeline.slice(0, 12).map((pt) => {
                const basePool =
                  simulation.startingLiquidPoolMinor > 0n
                    ? simulation.startingLiquidPoolMinor
                    : 1n;
                const ratioPct =
                  pt.remainingSavingsMinor > 0n
                    ? Math.max(
                        12,
                        Math.min(100, Number((pt.remainingSavingsMinor * 100n) / basePool))
                      )
                    : 10;
                return (
                  <View key={pt.month} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                    <View
                      style={{
                        width: '100%',
                        height: Math.round((ratioPct / 100) * 44),
                        borderRadius: 4,
                        backgroundColor:
                          pt.remainingSavingsMinor > 0n ? colors.success : colors.critical,
                      }}
                    />
                    <Text style={[typography.caption, { color: colors.textMuted, fontSize: 10 }]}>
                      M{pt.month}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text
              style={[
                typography.caption,
                { color: exhaustionMonth ? colors.warning : colors.success, fontWeight: '600' },
              ]}
            >
              {exhaustionMonth
                ? t('protection.exhaustedAtMonth', { month: exhaustionMonth })
                : t('protection.coveredFullDuration')}
            </Text>
          </View>
        )}

        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('protection.adjustInputs')}
            onPress={() => setShowInputsModal(true)}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label={t('protection.saveSnapshot')}
            variant="secondary"
            onPress={handleSaveSnapshot}
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      {/* BASELINE STRIP */}
      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.heading3, { color: colors.textPrimary }]}>
          {t('protection.simulatorTitle')}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {t('protection.simulatorSubtitle')}
        </Text>
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <View
            style={[
              styles.baselineBox,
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
              amountMinor={snapshot.assets.liquidMinor}
              currencyCode={currencyCode}
              size="small"
              color={colors.success}
            />
          </View>
          <View
            style={[
              styles.baselineBox,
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
        </View>
      </Card>

      {/* SAVED SNAPSHOTS + COMPARE */}
      {savedScenarios.length > 0 && (
        <Card style={{ gap: spacing.sm }}>
          <View style={[styles.rowBetween, { flexWrap: 'wrap', rowGap: 6 }]}>
            <Text style={[typography.heading3, { color: colors.textPrimary, flexShrink: 1 }]}>
              {t('protection.savedSnapshots')}
            </Text>
            {compareIds.length === 2 && (
              <Pressable
                onPress={() => setShowCompareModal(true)}
                style={[
                  styles.compareBtn,
                  { backgroundColor: colors.primary, borderRadius: radius.full },
                ]}
              >
                <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>
                  {t('protection.compareSnapshots')}
                </Text>
              </Pressable>
            )}
          </View>
          {savedScenarios.map((item) => {
            const selectedForCompare = compareIds.includes(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleCompare(item.id)}
                style={[
                  styles.snapshotRow,
                  {
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    backgroundColor: selectedForCompare
                      ? 'rgba(115, 169, 255, 0.12)'
                      : 'transparent',
                    borderRadius: radius.input,
                    padding: spacing.xs,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                    {scenarioLabel(item.scenarioType)} ({item.durationMonths} {t('common.months')})
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {item.savedAt} • -{item.incomeReductionPct}% • {item.estimatedRunwayMonths}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setViewingSnapshot(item)}
                  style={{ padding: 6 }}
                >
                  <Eye size={17} color={colors.primary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPendingDeleteId(item.id)}
                  style={{ padding: 6 }}
                >
                  <Trash2 size={17} color={colors.textMuted} />
                </Pressable>
              </Pressable>
            );
          })}
        </Card>
      )}

      {/* CALCULATION TRANSPARENCY */}
      <Card style={{ gap: spacing.xs }}>
        <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
          {t('protection.assumptionsTitle')}
        </Text>
        {simulation.assumptions.map((line) => (
          <Text key={line} style={[typography.caption, { color: colors.textMuted }]}>
            • {line}
          </Text>
        ))}
      </Card>

      {/* ADJUST SCENARIO INPUTS MODAL (LIKE ADD EXPENSE + LIVE PREVIEW BAR) */}
      <BottomSheetModal
        visible={showInputsModal}
        title={t('protection.adjustInputs')}
        onClose={() => setShowInputsModal(false)}
      >
        {/* LIVE RESULT PREVIEW INSIDE MODAL */}
        <View
          style={[
            styles.livePreviewBox,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: runwayToneColor,
              borderRadius: radius.input,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.estimatedRunway')}
            </Text>
            <Text style={[typography.heading2, { color: runwayToneColor }]}>
              {simulation.estimatedRunwayMonths === 'sustainable'
                ? t('protection.sustainable')
                : `${simulation.estimatedRunwayMonths} ${t('common.months')}`}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.scenarioFundingGap')}
            </Text>
            <MoneyAmount
              amountMinor={simulation.fundingGapMinor}
              currencyCode={currencyCode}
              size="small"
              color={simulation.fundingGapMinor > 0n ? colors.critical : colors.success}
            />
          </View>
        </View>

        <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
          {t('protection.groupIncomeDuration').toUpperCase()}
        </Text>
        <View style={[styles.row, { gap: spacing.xs }]}>
          {REDUCTION_STEPS.map((pct) => {
            const active = reductionPctInput === String(pct);
            return (
              <Pressable
                key={pct}
                accessibilityRole="button"
                onPress={() => setReductionPctInput(String(pct))}
                style={[
                  styles.stepPill,
                  {
                    minHeight: 38,
                    borderRadius: radius.button,
                    backgroundColor: active ? colors.primary : colors.secondaryBackground,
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
                  -{pct}%
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={{ flex: 1 }}>
            <FormInput
              label={t('protection.incomeReductionPct')}
              value={reductionPctInput}
              onChangeText={setReductionPctInput}
              keyboardType="number-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput
              label={t('protection.durationMonths')}
              value={durationInput}
              onChangeText={setDurationInput}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]}>
          {t('protection.groupEmergencyExpenses').toUpperCase()}
        </Text>
        <FormInput
          label={`${t('protection.oneTimeCost')} (${currencyCode})`}
          value={oneTimeCostInput}
          onChangeText={setOneTimeCostInput}
          keyboardType="decimal-pad"
        />

        <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
          {t('protection.groupInsuranceProtection').toUpperCase()}
        </Text>
        <FormInput
          label={`${t('protection.protectionPayout')} (${currencyCode})`}
          value={protectionPayoutInput}
          onChangeText={setProtectionPayoutInput}
          keyboardType="decimal-pad"
        />

        <PrimaryButton
          label={t('common.done')}
          onPress={() => setShowInputsModal(false)}
          style={{ marginTop: spacing.xs }}
        />
      </BottomSheetModal>

      {/* SNAPSHOT DETAILS MODAL */}
      <BottomSheetModal
        visible={viewingSnapshot !== null}
        title={t('protection.snapshotDetails')}
        onClose={() => setViewingSnapshot(null)}
      >
        {viewingSnapshot && (
          <View style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>Scenario</Text>
              <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                {scenarioLabel(viewingSnapshot.scenarioType)}
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {t('protection.durationMonths')}
              </Text>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {viewingSnapshot.durationMonths} {t('common.months')}
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {t('protection.estimatedRunway')}
              </Text>
              <Text style={[typography.body, { color: colors.accent, fontWeight: '700' }]}>
                {viewingSnapshot.estimatedRunwayMonths}
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {t('protection.scenarioFundingGap')}
              </Text>
              <MoneyAmount
                amountMinor={viewingSnapshot.fundingGapMinor}
                currencyCode={viewingSnapshot.currencyCode}
                size="small"
                color={colors.warning}
              />
            </View>
          </View>
        )}
      </BottomSheetModal>

      {/* COMPARE 2 SNAPSHOTS MODAL */}
      <BottomSheetModal
        visible={showCompareModal}
        title={t('protection.compareSnapshots')}
        onClose={() => setShowCompareModal(false)}
      >
        <View style={[styles.row, { gap: spacing.sm }]}>
          {comparedItems.map((item) => (
            <Card key={item.id} style={{ flex: 1, gap: spacing.xs }}>
              <Text style={[typography.body, { color: colors.primary, fontWeight: '700' }]}>
                {scenarioLabel(item.scenarioType)}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {item.durationMonths} {t('common.months')} • -{item.incomeReductionPct}%
              </Text>
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>
                {item.estimatedRunwayMonths}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {t('protection.scenarioFundingGap')}:
              </Text>
              <MoneyAmount
                amountMinor={item.fundingGapMinor}
                currencyCode={item.currencyCode}
                size="small"
                color={colors.warning}
              />
            </Card>
          ))}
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
            removeScenarioSnapshot(pendingDeleteId);
            setCompareIds((prev) => prev.filter((x) => x !== pendingDeleteId));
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
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  presetChip: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
  },
  adjustChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  paramSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  livePreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    gap: 10,
  },
  baselineBox: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    gap: 4,
  },
  stepPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  compareBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  snapshotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
