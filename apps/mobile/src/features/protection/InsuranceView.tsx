import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Eye, HeartPulse, Home, Pencil, Shield, ShieldAlert, Tag, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { SupportedCurrencyCode } from '@lifeguard/contracts';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateField } from '../../components/DateField';
import { FormInput } from '../../components/FormInput';
import { MoneyAmount } from '../../components/MoneyAmount';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SelectDropdown } from '../../components/SelectDropdown';
import { useAppStore } from '../../store/useAppStore';
import {
  useFinancialStore,
  type InsuranceCoverageType,
  type LocalInsurancePolicy,
} from '../../store/useFinancialStore';
import { useTheme } from '../../theme/ThemeProvider';
import { getCurrencyMeta, parseDisplayAmountToMinor } from '../../utils/formatMoney';
import { ISO_CURRENCY_DROPDOWN_OPTIONS } from '../../utils/multiCurrency';

type PolicyStatus = 'active' | 'expiring_soon' | 'expired' | 'pending';
type PolicyFilter = 'all' | 'active' | 'expiring_soon' | 'expired';
type PaymentFreq = 'monthly' | 'quarterly' | 'yearly';

const POLICY_TYPES: { key: InsuranceCoverageType; labelKey: string }[] = [
  { key: 'health', labelKey: 'protection.typeHealth' },
  { key: 'life', labelKey: 'protection.typeLife' },
  { key: 'accident', labelKey: 'protection.typeAccident' },
  { key: 'property', labelKey: 'protection.typeProperty' },
  { key: 'other', labelKey: 'protection.typeOther' },
];

const PAYMENT_FREQS: { key: PaymentFreq; labelKey: string }[] = [
  { key: 'monthly', labelKey: 'protection.freqMonthly' },
  { key: 'quarterly', labelKey: 'protection.freqQuarterly' },
  { key: 'yearly', labelKey: 'protection.freqYearly' },
];

function computePolicyStatus(policy: LocalInsurancePolicy): PolicyStatus {
  if (policy.isPending) return 'pending';
  if (!policy.expiryDate) return 'active';
  const todayIso = new Date().toISOString().slice(0, 10);
  if (policy.expiryDate < todayIso) return 'expired';
  const diffMs = new Date(policy.expiryDate).getTime() - new Date(todayIso).getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 60) return 'expiring_soon';
  return 'active';
}

function annualizePremiumMinor(premiumMinor: bigint, freq?: PaymentFreq): bigint {
  if (freq === 'monthly') return premiumMinor * 12n;
  if (freq === 'quarterly') return premiumMinor * 4n;
  return premiumMinor;
}

function minorToPlainString(amountMinor: bigint, currencyCode: string): string {
  const meta = getCurrencyMeta(currencyCode);
  const scale = 10n ** BigInt(meta.minorUnitExponent);
  const whole = amountMinor / scale;
  const frac = amountMinor % scale;
  if (meta.defaultDisplayDecimals === 0 || frac === 0n) {
    return whole.toString();
  }
  return `${whole.toString()}.${frac.toString().padStart(meta.minorUnitExponent, '0')}`;
}

export function InsuranceView() {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const policies = useFinancialStore((s) => s.policies);
  const addPolicy = useFinancialStore((s) => s.addPolicy);
  const updatePolicy = useFinancialStore((s) => s.updatePolicy);
  const removePolicy = useFinancialStore((s) => s.removePolicy);

  const [filter, setFilter] = useState<PolicyFilter>('all');
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingPolicy, setViewingPolicy] = useState<LocalInsurancePolicy | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Form fields
  const [entryCurrency, setEntryCurrency] = useState<SupportedCurrencyCode>(currencyCode);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [policyName, setPolicyName] = useState('');
  const [providerName, setProviderName] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [coverageType, setCoverageType] = useState<InsuranceCoverageType>('health');
  const [coverageAmountInput, setCoverageAmountInput] = useState('');
  const [premiumAmountInput, setPremiumAmountInput] = useState('');
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFreq>('yearly');
  const [startDateInput, setStartDateInput] = useState('');
  const [expiryDateInput, setExpiryDateInput] = useState('');
  const [beneficiary, setBeneficiary] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const enrichedPolicies = useMemo(
    () => policies.map((p) => ({ policy: p, status: computePolicyStatus(p) })),
    [policies]
  );

  const summary = useMemo(() => {
    const sameCurr = enrichedPolicies.filter((e) => e.policy.currencyCode === currencyCode);
    const activeItems = sameCurr.filter(
      (e) => e.status === 'active' || e.status === 'expiring_soon'
    );
    const totalCoverageMinor = activeItems.reduce(
      (sum, e) => sum + e.policy.coverageAmountMinor,
      0n
    );
    const annualPremiumMinor = activeItems.reduce(
      (sum, e) => sum + annualizePremiumMinor(e.policy.premiumMinor, e.policy.paymentFrequency),
      0n
    );
    const upcomingExpiry = activeItems
      .map((e) => e.policy.expiryDate)
      .filter((d): d is string => Boolean(d))
      .sort()[0] ?? null;

    return {
      totalCoverageMinor,
      activeCount: activeItems.length,
      annualPremiumMinor,
      upcomingExpiry,
    };
  }, [enrichedPolicies, currencyCode]);

  const visiblePolicies = useMemo(() => {
    if (filter === 'all') return enrichedPolicies;
    return enrichedPolicies.filter((e) => e.status === filter);
  }, [enrichedPolicies, filter]);

  const resetForm = () => {
    setEditingId(null);
    setEntryCurrency(currencyCode);
    setCurrencyDropdownOpen(false);
    setPolicyName('');
    setProviderName('');
    setPolicyNumber('');
    setCoverageType('health');
    setCoverageAmountInput('');
    setPremiumAmountInput('');
    setPaymentFrequency('yearly');
    setStartDateInput('');
    setExpiryDateInput('');
    setBeneficiary('');
    setNotes('');
    setError(null);
    setShowFormModal(false);
  };

  const openAddModal = () => {
    resetForm();
    setStartDateInput(new Date().toISOString().slice(0, 10));
    setShowFormModal(true);
  };

  const openEditModal = (p: LocalInsurancePolicy) => {
    setEditingId(p.id);
    setEntryCurrency(p.currencyCode);
    setCurrencyDropdownOpen(false);
    setPolicyName(p.policyName);
    setProviderName(p.providerName);
    setPolicyNumber(p.policyNumber ?? '');
    setCoverageType(p.coverageType);
    setCoverageAmountInput(minorToPlainString(p.coverageAmountMinor, p.currencyCode));
    setPremiumAmountInput(minorToPlainString(p.premiumMinor, p.currencyCode));
    setPaymentFrequency(p.paymentFrequency ?? 'yearly');
    setStartDateInput(p.startDate ?? '');
    setExpiryDateInput(p.expiryDate ?? '');
    setBeneficiary(p.beneficiary ?? '');
    setNotes(p.notes ?? '');
    setError(null);
    setShowFormModal(true);
  };

  const handleSave = () => {
    if (!policyName.trim() || !providerName.trim()) {
      setError(t('common.requiredField'));
      return;
    }
    const coverageMinor = parseDisplayAmountToMinor(coverageAmountInput, entryCurrency);
    if (!coverageMinor || coverageMinor <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }
    const premiumMinor = parseDisplayAmountToMinor(premiumAmountInput || '0', entryCurrency) ?? 0n;

    const payload = {
      policyName: policyName.trim(),
      providerName: providerName.trim(),
      policyNumber: policyNumber.trim() || undefined,
      coverageType,
      coverageAmountMinor: coverageMinor,
      premiumMinor,
      currencyCode: entryCurrency,
      paymentFrequency,
      startDate: startDateInput.trim() || undefined,
      expiryDate: expiryDateInput.trim() || undefined,
      beneficiary: beneficiary.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    if (editingId) {
      updatePolicy(editingId, payload);
    } else {
      addPolicy({
        id: `pol-${Date.now()}`,
        ...payload,
      });
    }

    showToast(t('common.saved'), 'success');
    resetForm();
  };

  const statusMeta = (status: PolicyStatus) => {
    switch (status) {
      case 'active':
        return { label: t('protection.statusActive'), color: colors.success };
      case 'expiring_soon':
        return { label: t('protection.statusExpiringSoon'), color: colors.warning };
      case 'expired':
        return { label: t('protection.statusExpired'), color: colors.critical };
      default:
        return { label: t('protection.statusPending'), color: colors.primary };
    }
  };

  const typeLabel = (ct: InsuranceCoverageType) => {
    const found = POLICY_TYPES.find((item) => item.key === ct);
    return found ? t(found.labelKey) : ct;
  };

  const freqLabel = (f?: PaymentFreq) => {
    if (f === 'monthly') return t('protection.freqMonthly');
    if (f === 'quarterly') return t('protection.freqQuarterly');
    return t('protection.freqYearly');
  };

  const renderPolicyIcon = (ct: InsuranceCoverageType) => {
    switch (ct) {
      case 'health':
        return <HeartPulse size={18} color={colors.critical} />;
      case 'life':
        return <Shield size={18} color={colors.accent} />;
      case 'accident':
        return <ShieldAlert size={18} color={colors.warning} />;
      case 'property':
        return <Home size={18} color={colors.primary} />;
      default:
        return <Tag size={18} color={colors.textSecondary} />;
    }
  };

  return (
    <>
      {/* OVERVIEW SUMMARY CARDS */}
      <Card elevated style={{ gap: spacing.md }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.heading3, { color: colors.textPrimary, flex: 1 }]}>
            {t('protection.insuranceTitle')}
          </Text>
          <Shield size={20} color={colors.accent} />
        </View>

        <View style={[styles.summaryGrid, { gap: spacing.sm }]}>
          <View
            style={[
              styles.summaryBox,
              { backgroundColor: colors.secondaryBackground, borderColor: colors.border, borderRadius: radius.input },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.totalCoverage')}
            </Text>
            <MoneyAmount
              amountMinor={summary.totalCoverageMinor}
              currencyCode={currencyCode}
              size="small"
              color={colors.accent}
            />
          </View>
          <View
            style={[
              styles.summaryBox,
              { backgroundColor: colors.secondaryBackground, borderColor: colors.border, borderRadius: radius.input },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.activePoliciesLabel')}
            </Text>
            <Text style={[typography.heading3, { color: colors.textPrimary }]}>
              {summary.activeCount}
            </Text>
          </View>
          <View
            style={[
              styles.summaryBox,
              { backgroundColor: colors.secondaryBackground, borderColor: colors.border, borderRadius: radius.input },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.annualPremium')}
            </Text>
            <MoneyAmount
              amountMinor={summary.annualPremiumMinor}
              currencyCode={currencyCode}
              size="small"
            />
          </View>
          <View
            style={[
              styles.summaryBox,
              { backgroundColor: colors.secondaryBackground, borderColor: colors.border, borderRadius: radius.input },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('protection.nextRenewal')}
            </Text>
            <Text style={[typography.body, { color: colors.warning, fontWeight: '600' }]}>
              {summary.upcomingExpiry ?? '—'}
            </Text>
          </View>
        </View>

        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {t('protection.insuranceDisclaimer')}
        </Text>
        <PrimaryButton label={t('protection.addPolicy')} onPress={openAddModal} />
      </Card>

      {/* STATUS FILTER PILLS */}
      <View style={[styles.rowWrap, { gap: spacing.xs }]}>
        {(
          [
            { key: 'all', label: t('activity.filterAll') },
            { key: 'active', label: t('protection.statusActive') },
            { key: 'expiring_soon', label: t('protection.statusExpiringSoon') },
            { key: 'expired', label: t('protection.statusExpired') },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="button"
              onPress={() => setFilter(tab.key)}
              style={[
                styles.filterPill,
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
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* POLICY LIST */}
      {visiblePolicies.length === 0 ? (
        <Card>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('protection.noPolicies')}
          </Text>
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {visiblePolicies.map(({ policy, status }) => {
            const st = statusMeta(status);
            return (
              <Card key={policy.id} style={{ gap: spacing.sm }}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: colors.secondaryBackground, borderRadius: radius.input },
                      ]}
                    >
                      {renderPolicyIcon(policy.coverageType)}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          typography.bodyLarge,
                          { color: colors.textPrimary, fontWeight: '600' },
                        ]}
                      >
                        {policy.policyName}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>
                        {policy.providerName}
                        {policy.policyNumber ? ` • #${policy.policyNumber}` : ''}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: colors.secondaryBackground,
                        borderColor: st.color,
                        borderRadius: radius.full,
                      },
                    ]}
                  >
                    <Text style={[typography.caption, { color: st.color, fontWeight: '700' }]}>
                      {st.label}
                    </Text>
                  </View>
                </View>

                <View style={[styles.rowBetween, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.xs }]}>
                  <View>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {t('protection.coverageAmount')}
                    </Text>
                    <MoneyAmount
                      amountMinor={policy.coverageAmountMinor}
                      currencyCode={policy.currencyCode}
                      size="small"
                      color={colors.accent}
                    />
                  </View>
                  <View>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {freqLabel(policy.paymentFrequency)}
                    </Text>
                    <MoneyAmount
                      amountMinor={policy.premiumMinor}
                      currencyCode={policy.currencyCode}
                      size="small"
                    />
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {t('protection.expiryDate')}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}>
                      {policy.expiryDate ?? '—'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.rowBetween, { justifyContent: 'flex-end', gap: 12 }]}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setViewingPolicy(policy)}
                    style={[styles.miniAction, { backgroundColor: colors.secondaryBackground, borderRadius: radius.button }]}
                  >
                    <Eye size={15} color={colors.primary} />
                    <Text style={[typography.caption, { color: colors.primary, fontWeight: '600' }]}>
                      {t('protection.policyDetails')}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openEditModal(policy)}
                    style={{ padding: 6 }}
                  >
                    <Pencil size={17} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPendingDeleteId(policy.id)}
                    style={{ padding: 6 }}
                  >
                    <Trash2 size={17} color={colors.textMuted} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {/* ADD / EDIT POLICY MODAL */}
      <BottomSheetModal
        visible={showFormModal}
        title={editingId ? t('protection.editPolicy') : t('protection.addPolicy')}
        onClose={resetForm}
      >
        <FormInput label={t('protection.policyName')} value={policyName} onChangeText={setPolicyName} />
        <FormInput label={t('protection.providerName')} value={providerName} onChangeText={setProviderName} />
        <FormInput
          label={t('protection.policyNumber')}
          value={policyNumber}
          onChangeText={setPolicyNumber}
          placeholder="e.g. POL-2026-001"
        />

        <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
          {t('protection.policyType')}
        </Text>
        <View style={[styles.rowWrap, { gap: spacing.xs }]}>
          {POLICY_TYPES.map((pt) => {
            const active = coverageType === pt.key;
            return (
              <Pressable
                key={pt.key}
                onPress={() => setCoverageType(pt.key)}
                style={[
                  styles.filterPill,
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
                  {t(pt.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SelectDropdown
          label={t('currency.selectCurrency')}
          value={entryCurrency}
          options={ISO_CURRENCY_DROPDOWN_OPTIONS}
          searchable
          searchPlaceholder={t('profile.searchCurrency')}
          isOpen={currencyDropdownOpen}
          onToggle={setCurrencyDropdownOpen}
          onChange={(val) => setEntryCurrency(val as SupportedCurrencyCode)}
        />
        <FormInput
          label={`${t('protection.coverageAmount')} (${entryCurrency})`}
          value={coverageAmountInput}
          onChangeText={setCoverageAmountInput}
          keyboardType="decimal-pad"
          error={error}
        />
        <FormInput
          label={`${t('protection.premiumAmount')} (${entryCurrency})`}
          value={premiumAmountInput}
          onChangeText={setPremiumAmountInput}
          keyboardType="decimal-pad"
        />

        <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
          {t('protection.paymentFrequency')}
        </Text>
        <View style={[styles.row, { gap: spacing.xs }]}>
          {PAYMENT_FREQS.map((fq) => {
            const active = paymentFrequency === fq.key;
            return (
              <Pressable
                key={fq.key}
                onPress={() => setPaymentFrequency(fq.key)}
                style={[
                  styles.pill,
                  {
                    minHeight: layout.minTouchTarget,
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
                  {t(fq.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <DateField label={t('protection.startDate')} value={startDateInput} onChange={setStartDateInput} />
        <DateField label={t('protection.expiryDate')} value={expiryDateInput} onChange={setExpiryDateInput} />
        <FormInput label={t('protection.beneficiary')} value={beneficiary} onChangeText={setBeneficiary} />
        <FormInput label={t('protection.notes')} value={notes} onChangeText={setNotes} />

        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton label={t('common.cancel')} variant="secondary" onPress={resetForm} style={{ flex: 1 }} />
          <PrimaryButton label={t('common.save')} onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>

      {/* POLICY DETAILS MODAL */}
      <BottomSheetModal
        visible={viewingPolicy !== null}
        title={t('protection.policyDetails')}
        onClose={() => setViewingPolicy(null)}
      >
        {viewingPolicy && (
          <View style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.policyName')}</Text>
              <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '700' }]}>
                {viewingPolicy.policyName}
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.providerName')}</Text>
              <Text style={[typography.body, { color: colors.textPrimary }]}>{viewingPolicy.providerName}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.policyType')}</Text>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {typeLabel(viewingPolicy.coverageType)}
              </Text>
            </View>
            {viewingPolicy.policyNumber && (
              <View style={styles.rowBetween}>
                <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.policyNumber')}</Text>
                <Text style={[typography.body, { color: colors.textPrimary }]}>{viewingPolicy.policyNumber}</Text>
              </View>
            )}
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.coverageAmount')}</Text>
              <MoneyAmount
                amountMinor={viewingPolicy.coverageAmountMinor}
                currencyCode={viewingPolicy.currencyCode}
                size="small"
                color={colors.accent}
              />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.premiumAmount')}</Text>
              <MoneyAmount
                amountMinor={viewingPolicy.premiumMinor}
                currencyCode={viewingPolicy.currencyCode}
                size="small"
              />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.startDate')}</Text>
              <Text style={[typography.body, { color: colors.textPrimary }]}>{viewingPolicy.startDate ?? '—'}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.expiryDate')}</Text>
              <Text style={[typography.body, { color: colors.warning, fontWeight: '600' }]}>
                {viewingPolicy.expiryDate ?? '—'}
              </Text>
            </View>
            {viewingPolicy.beneficiary && (
              <View style={styles.rowBetween}>
                <Text style={[typography.body, { color: colors.textMuted }]}>{t('protection.beneficiary')}</Text>
                <Text style={[typography.body, { color: colors.textPrimary }]}>{viewingPolicy.beneficiary}</Text>
              </View>
            )}
            {viewingPolicy.notes && (
              <View style={{ gap: 4, marginTop: spacing.xs }}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>{t('protection.notes')}</Text>
                <Text style={[typography.body, { color: colors.textSecondary }]}>{viewingPolicy.notes}</Text>
              </View>
            )}
          </View>
        )}
      </BottomSheetModal>

      <ConfirmDialog
        visible={pendingDeleteId !== null}
        title={t('common.confirmDeleteTitle')}
        message={t('common.confirmDeleteMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => {
          if (pendingDeleteId) {
            removePolicy(pendingDeleteId);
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
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  summaryBox: {
    width: '47%',
    flexGrow: 1,
    padding: 12,
    borderWidth: 1,
    gap: 4,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
  },
  miniAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
