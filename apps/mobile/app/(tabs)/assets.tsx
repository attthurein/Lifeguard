import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pencil, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { LiquidityType, SupportedCurrencyCode } from '@lifeguard/contracts';
import { BottomSheetModal } from '../../src/components/BottomSheetModal';
import { Card } from '../../src/components/Card';
import { CategoryIcon } from '../../src/components/CategoryIcon';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { FormInput } from '../../src/components/FormInput';
import { MoneyAmount } from '../../src/components/MoneyAmount';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import {
  SelectDropdown,
  type SelectDropdownOption,
} from '../../src/components/SelectDropdown';
import { DebtPayoffPlannerCard } from '../../src/features/assets/DebtPayoffPlannerCard';
import { SavingsGoalsSection } from '../../src/features/assets/SavingsGoalsSection';
import { computeFinancialSnapshot } from '../../src/services/financialSnapshot';
import { useAppStore } from '../../src/store/useAppStore';
import {
  useFinancialStore,
  type LocalAssetItem,
  type LocalLiabilityItem,
} from '../../src/store/useFinancialStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  ASSET_CATEGORIES,
  getAssetCategoryMeta,
  getLiabilityCategoryMeta,
  LIABILITY_CATEGORIES,
} from '../../src/utils/assetCategories';
import { getCurrencyMeta, parseDisplayAmountToMinor } from '../../src/utils/formatMoney';
import { ISO_CURRENCY_DROPDOWN_OPTIONS } from '../../src/utils/multiCurrency';

const LIQUIDITY_OPTIONS: LiquidityType[] = ['liquid', 'semi_liquid', 'illiquid'];

function minorToEditableString(amountMinor: bigint, currencyCode: string): string {
  const meta = getCurrencyMeta(currencyCode);
  const scale = 10n ** BigInt(meta.minorUnitExponent);
  const whole = amountMinor / scale;
  const frac = amountMinor % scale;
  if (meta.defaultDisplayDecimals === 0 || frac === 0n) {
    return whole.toString();
  }
  return `${whole.toString()}.${frac.toString().padStart(meta.minorUnitExponent, '0')}`;
}

export default function AssetsScreen() {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();

  const showToast = useAppStore((s) => s.showToast);
  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const emergencyTargetMonths = useFinancialStore((s) => s.emergencyTargetMonths);
  const incomes = useFinancialStore((s) => s.incomes);
  const expenses = useFinancialStore((s) => s.expenses);
  const assets = useFinancialStore((s) => s.assets);
  const liabilities = useFinancialStore((s) => s.liabilities);
  const addAsset = useFinancialStore((s) => s.addAsset);
  const updateAsset = useFinancialStore((s) => s.updateAsset);
  const removeAsset = useFinancialStore((s) => s.removeAsset);
  const addLiability = useFinancialStore((s) => s.addLiability);
  const updateLiability = useFinancialStore((s) => s.updateLiability);
  const removeLiability = useFinancialStore((s) => s.removeLiability);

  const [modalMode, setModalMode] = useState<'none' | 'asset' | 'liability'>('none');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryCurrency, setEntryCurrency] = useState<SupportedCurrencyCode>(currencyCode);
  const [name, setName] = useState('');
  const [primaryAmount, setPrimaryAmount] = useState('');
  const [secondaryAmount, setSecondaryAmount] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [assetCategory, setAssetCategory] = useState<string>('cash_bank');
  const [liabilityCategory, setLiabilityCategory] = useState<string>('housing_loan');
  const [liquidityType, setLiquidityType] = useState<LiquidityType>('liquid');
  const [openDropdown, setOpenDropdown] = useState<'none' | 'category' | 'currency'>('none');
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    kind: 'asset' | 'liability';
    id: string;
  } | null>(null);

  const snapshot = useMemo(
    () =>
      computeFinancialSnapshot({
        currencyCode,
        incomes: incomes.filter((i) => i.currencyCode === currencyCode),
        expenses: expenses.filter((e) => e.currencyCode === currencyCode),
        assets: assets.filter((a) => a.currencyCode === currencyCode),
        liabilities: liabilities.filter((l) => l.currencyCode === currencyCode),
        emergencyTargetMonths,
      }),
    [currencyCode, incomes, expenses, assets, liabilities, emergencyTargetMonths]
  );

  const closeModal = () => {
    setEditingId(null);
    setOpenDropdown('none');
    setName('');
    setPrimaryAmount('');
    setSecondaryAmount('');
    setInterestRate('');
    setError(null);
    setModalMode('none');
  };

  const openEditAsset = (item: LocalAssetItem) => {
    const meta = getAssetCategoryMeta(item.category, item.liquidityType);
    setEditingId(item.id);
    setOpenDropdown('none');
    setEntryCurrency(item.currencyCode);
    setName(item.name);
    setAssetCategory(meta.key);
    setPrimaryAmount(minorToEditableString(item.estimatedValueMinor, item.currencyCode));
    setSecondaryAmount(
      item.estimatedSaleMinor ? minorToEditableString(item.estimatedSaleMinor, item.currencyCode) : ''
    );
    setLiquidityType(item.liquidityType);
    setError(null);
    setModalMode('asset');
  };

  const openEditLiability = (item: LocalLiabilityItem) => {
    const meta = getLiabilityCategoryMeta(item.category);
    setEditingId(item.id);
    setOpenDropdown('none');
    setEntryCurrency(item.currencyCode);
    setName(item.name);
    setLiabilityCategory(meta.key);
    setPrimaryAmount(minorToEditableString(item.outstandingMinor, item.currencyCode));
    setSecondaryAmount(minorToEditableString(item.monthlyPaymentMinor, item.currencyCode));
    setInterestRate(item.interestRateDecimal ?? '');
    setError(null);
    setModalMode('liability');
  };

  const assetCategoryOptions = useMemo<SelectDropdownOption[]>(
    () =>
      ASSET_CATEGORIES.map((c) => ({
        value: c.key,
        label: t(`assetCategories.${c.key}`),
        iconName: c.iconName,
        tintColor: c.tintColor,
        tintBg: c.tintBg,
      })),
    [t]
  );

  const liabilityCategoryOptions = useMemo<SelectDropdownOption[]>(
    () =>
      LIABILITY_CATEGORIES.map((c) => ({
        value: c.key,
        label: t(`liabilityCategories.${c.key}`),
        iconName: c.iconName,
        tintColor: c.tintColor,
        tintBg: c.tintBg,
      })),
    [t]
  );

  const handleSave = () => {
    if (!name.trim()) {
      setError(t('common.requiredField'));
      return;
    }
    const primaryMinor = parseDisplayAmountToMinor(primaryAmount, entryCurrency);
    if (!primaryMinor || primaryMinor <= 0n) {
      setError(t('common.invalidAmount'));
      return;
    }

    if (modalMode === 'asset') {
      const saleMinor = secondaryAmount.trim()
        ? parseDisplayAmountToMinor(secondaryAmount, entryCurrency)
        : null;
      if (editingId) {
        updateAsset(editingId, {
          name: name.trim(),
          category: assetCategory,
          liquidityType,
          estimatedValueMinor: primaryMinor,
          estimatedSaleMinor: saleMinor ?? undefined,
          currencyCode: entryCurrency,
        });
      } else {
        addAsset({
          id: `ast-${Date.now()}`,
          name: name.trim(),
          category: assetCategory,
          liquidityType,
          estimatedValueMinor: primaryMinor,
          estimatedSaleMinor: saleMinor ?? undefined,
          currencyCode: entryCurrency,
        });
      }
    } else if (modalMode === 'liability') {
      const monthlyMinor = secondaryAmount.trim()
        ? (parseDisplayAmountToMinor(secondaryAmount, entryCurrency) ?? 0n)
        : 0n;
      if (editingId) {
        updateLiability(editingId, {
          name: name.trim(),
          category: liabilityCategory,
          outstandingMinor: primaryMinor,
          monthlyPaymentMinor: monthlyMinor,
          interestRateDecimal: interestRate.trim() || undefined,
          currencyCode: entryCurrency,
        });
      } else {
        addLiability({
          id: `liab-${Date.now()}`,
          name: name.trim(),
          category: liabilityCategory,
          outstandingMinor: primaryMinor,
          monthlyPaymentMinor: monthlyMinor,
          interestRateDecimal: interestRate.trim() || undefined,
          currencyCode: entryCurrency,
        });
      }
    }

    showToast(t('common.saved'), 'success');
    closeModal();
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'asset') {
      removeAsset(pendingDelete.id);
    } else {
      removeLiability(pendingDelete.id);
    }
    setPendingDelete(null);
    showToast(t('common.deleted'), 'info');
  };

  const liquidityLabel = (liq: LiquidityType) =>
    liq === 'liquid'
      ? t('assets.liquid')
      : liq === 'semi_liquid'
        ? t('assets.semiLiquid')
        : t('assets.illiquid');

  const liquidityColor = (liq: LiquidityType) =>
    liq === 'liquid'
      ? colors.accent
      : liq === 'semi_liquid'
        ? colors.primary
        : colors.textMuted;

  const pctOfTotal = (part: bigint) => {
    if (snapshot.assets.totalAssetsMinor <= 0n) return '0%';
    const pct = Number((part * 100n) / snapshot.assets.totalAssetsMinor);
    return `${pct}%`;
  };

  const groupedAssets = LIQUIDITY_OPTIONS.map((liq) => ({
    liquidityType: liq,
    items: assets.filter((a) => a.liquidityType === liq),
  })).filter((g) => g.items.length > 0);

  return (
    <ScreenContainer
      header={
        <Text style={[typography.heading2, { color: colors.textPrimary }]}>
          {t('assets.title')}
        </Text>
      }
    >

      <Card elevated style={{ gap: spacing.sm }}>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {t('assets.netWorth')}
        </Text>
        <MoneyAmount
          amountMinor={snapshot.netWorth.netWorthMinor}
          currencyCode={currencyCode}
          size="large"
          color={snapshot.netWorth.netWorthMinor >= 0n ? colors.success : colors.critical}
        />

        <View style={[styles.rowBetween, { marginTop: spacing.xs }]}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('assets.totalAssets')}
          </Text>
          <MoneyAmount
            amountMinor={snapshot.assets.totalAssetsMinor}
            currencyCode={currencyCode}
            size="small"
            color={colors.success}
          />
        </View>
        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('assets.totalLiabilities')}
          </Text>
          <MoneyAmount
            amountMinor={snapshot.debtBurden.totalOutstandingMinor}
            currencyCode={currencyCode}
            size="small"
            color={colors.warning}
          />
        </View>
        <View style={styles.rowBetween}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('assets.debtBurden')}
          </Text>
          <MoneyAmount
            amountMinor={snapshot.debtBurden.totalMonthlyPaymentsMinor}
            currencyCode={currencyCode}
            size="small"
          />
        </View>
        {snapshot.debtBurden.debtToIncomePct !== null && (
          <View style={styles.rowBetween}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {t('assets.debtToIncome')}
            </Text>
            <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]}>
              {snapshot.debtBurden.debtToIncomePct}%
            </Text>
          </View>
        )}
      </Card>

      {/* ASSET ALLOCATION CHART */}
      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.heading3, { color: colors.textPrimary }]}>
          {t('assets.allocationTitle')}
        </Text>
        {snapshot.assets.totalAssetsMinor > 0n && (
          <View
            style={{
              flexDirection: 'row',
              height: 12,
              borderRadius: radius.full,
              overflow: 'hidden',
              backgroundColor: colors.secondaryBackground,
            }}
          >
            {snapshot.assets.liquidMinor > 0n && (
              <View
                style={{
                  flex:
                    Number((snapshot.assets.liquidMinor * 1000n) / snapshot.assets.totalAssetsMinor) ||
                    1,
                  backgroundColor: colors.accent,
                }}
              />
            )}
            {snapshot.assets.semiLiquidMinor > 0n && (
              <View
                style={{
                  flex:
                    Number(
                      (snapshot.assets.semiLiquidMinor * 1000n) / snapshot.assets.totalAssetsMinor
                    ) || 1,
                  backgroundColor: colors.primary,
                }}
              />
            )}
            {snapshot.assets.illiquidMinor > 0n && (
              <View
                style={{
                  flex:
                    Number(
                      (snapshot.assets.illiquidMinor * 1000n) / snapshot.assets.totalAssetsMinor
                    ) || 1,
                  backgroundColor: colors.textMuted,
                }}
              />
            )}
          </View>
        )}

        {(
          [
            { key: 'liquid' as const, val: snapshot.assets.liquidMinor },
            { key: 'semi_liquid' as const, val: snapshot.assets.semiLiquidMinor },
            { key: 'illiquid' as const, val: snapshot.assets.illiquidMinor },
          ] as const
        ).map((row) => (
          <View key={row.key} style={styles.rowBetween}>
            <View style={styles.legendLeft}>
              <View style={[styles.dot, { backgroundColor: liquidityColor(row.key) }]} />
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {liquidityLabel(row.key)} ({pctOfTotal(row.val)})
              </Text>
            </View>
            <MoneyAmount amountMinor={row.val} currencyCode={currencyCode} size="small" />
          </View>
        ))}

        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
          {t('assets.illiquidNote')}
        </Text>
      </Card>

      <View style={[styles.row, { gap: spacing.sm }]}>
        <PrimaryButton
          label={t('assets.addAsset')}
          onPress={() => {
            setEditingId(null);
            setOpenDropdown('none');
            setEntryCurrency(currencyCode);
            setAssetCategory('cash_bank');
            setLiquidityType('liquid');
            setModalMode('asset');
            setError(null);
          }}
          style={{ flex: 1 }}
        />
        <PrimaryButton
          label={t('assets.addLiability')}
          variant="secondary"
          onPress={() => {
            setEditingId(null);
            setOpenDropdown('none');
            setEntryCurrency(currencyCode);
            setLiabilityCategory('housing_loan');
            setModalMode('liability');
            setError(null);
          }}
          style={{ flex: 1 }}
        />
      </View>

      {/* ASSETS GROUPED BY LIQUIDITY */}
      <View style={{ gap: spacing.md }}>
        <Text style={[typography.heading3, { color: colors.textPrimary }]}>
          {t('assets.totalAssets')}
        </Text>
        {groupedAssets.length === 0 ? (
          <Card>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {t('assets.noAssets')}
            </Text>
          </Card>
        ) : (
          groupedAssets.map((group) => (
            <View key={group.liquidityType} style={{ gap: spacing.xs }}>
              <Text
                style={[
                  typography.caption,
                  { color: liquidityColor(group.liquidityType), fontWeight: '700' },
                ]}
              >
                {liquidityLabel(group.liquidityType).toUpperCase()}
              </Text>
              {group.items.map((item) => {
                const catMeta = getAssetCategoryMeta(item.category, item.liquidityType);
                return (
                  <Card key={item.id} style={styles.rowBetween}>
                    <View
                      style={[
                        styles.catIconBox,
                        { backgroundColor: catMeta.tintBg, borderRadius: radius.full },
                      ]}
                    >
                      <CategoryIcon name={catMeta.iconName} color={catMeta.tintColor} size={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '500' }]}
                      >
                        {item.name}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>
                        {t(`assetCategories.${catMeta.key}`)}
                      </Text>
                    </View>
                    <MoneyAmount
                      amountMinor={item.estimatedValueMinor}
                      currencyCode={item.currencyCode}
                      size="small"
                      color={colors.textPrimary}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('common.edit')}
                      onPress={() => openEditAsset(item)}
                      style={{ padding: 6 }}
                    >
                      <Pencil size={16} color={colors.primary} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('common.delete')}
                      onPress={() => setPendingDelete({ kind: 'asset', id: item.id })}
                      style={{ padding: 6 }}
                    >
                      <Trash2 size={16} color={colors.textMuted} />
                    </Pressable>
                  </Card>
                );
              })}
            </View>
          ))
        )}
      </View>

      {/* SAVINGS GOALS */}
      <SavingsGoalsSection />

      {/* LIABILITIES */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.heading3, { color: colors.textPrimary }]}>
          {t('assets.totalLiabilities')}
        </Text>
        {liabilities.length === 0 ? (
          <Card>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {t('assets.noLiabilities')}
            </Text>
          </Card>
        ) : (
          liabilities.map((item) => {
            const catMeta = getLiabilityCategoryMeta(item.category);
            return (
              <Card key={item.id} style={styles.rowBetween}>
                <View
                  style={[
                    styles.catIconBox,
                    { backgroundColor: catMeta.tintBg, borderRadius: radius.full },
                  ]}
                >
                  <CategoryIcon name={catMeta.iconName} color={catMeta.tintColor} size={18} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '500' }]}
                  >
                    {item.name}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {t(`liabilityCategories.${catMeta.key}`)} •{' '}
                    <MoneyAmount
                      amountMinor={item.monthlyPaymentMinor}
                      currencyCode={item.currencyCode}
                      size="small"
                      color={colors.textMuted}
                    />
                  </Text>
                </View>
                <MoneyAmount
                  amountMinor={item.outstandingMinor}
                  currencyCode={item.currencyCode}
                  size="small"
                  color={colors.warning}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.edit')}
                  onPress={() => openEditLiability(item)}
                  style={{ padding: 6 }}
                >
                  <Pencil size={16} color={colors.primary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.delete')}
                  onPress={() => setPendingDelete({ kind: 'liability', id: item.id })}
                  style={{ padding: 6 }}
                >
                  <Trash2 size={16} color={colors.textMuted} />
                </Pressable>
              </Card>
            );
          })
        )}
      </View>

      {/* DEBT PAYOFF PLANNER (AVALANCHE / SNOWBALL) */}
      <DebtPayoffPlannerCard />

      {/* ADD / EDIT ASSET OR LIABILITY MODAL */}
      <BottomSheetModal
        visible={modalMode !== 'none'}
        title={
          modalMode === 'asset'
            ? editingId
              ? t('assets.editAsset')
              : t('assets.addAsset')
            : editingId
              ? t('assets.editLiability')
              : t('assets.addLiability')
        }
        onClose={closeModal}
      >
        <SelectDropdown
          label={t('activity.categoryLabel')}
          value={modalMode === 'asset' ? assetCategory : liabilityCategory}
          options={modalMode === 'asset' ? assetCategoryOptions : liabilityCategoryOptions}
          isOpen={openDropdown === 'category'}
          onToggle={(next) => setOpenDropdown(next ? 'category' : 'none')}
          onChange={(val) => {
            if (modalMode === 'asset') {
              setAssetCategory(val);
              const found = ASSET_CATEGORIES.find((c) => c.key === val);
              if (found) setLiquidityType(found.defaultLiquidity);
            } else {
              setLiabilityCategory(val);
            }
          }}
        />
        <FormInput
          label={modalMode === 'asset' ? t('assets.assetName') : t('assets.liabilityName')}
          value={name}
          onChangeText={setName}
        />
        <SelectDropdown
          label={t('currency.selectCurrency')}
          value={entryCurrency}
          options={ISO_CURRENCY_DROPDOWN_OPTIONS}
          searchable
          searchPlaceholder={t('profile.searchCurrency')}
          isOpen={openDropdown === 'currency'}
          onToggle={(next) => setOpenDropdown(next ? 'currency' : 'none')}
          onChange={(val) => setEntryCurrency(val as SupportedCurrencyCode)}
        />
        <FormInput
          label={`${modalMode === 'asset' ? t('assets.estimatedValue') : t('assets.outstandingBalance')} (${entryCurrency})`}
          value={primaryAmount}
          onChangeText={setPrimaryAmount}
          keyboardType="decimal-pad"
          error={error}
        />
        <FormInput
          label={`${modalMode === 'asset' ? t('assets.estimatedSale') : t('assets.monthlyPayment')} (${entryCurrency})`}
          value={secondaryAmount}
          onChangeText={setSecondaryAmount}
          keyboardType="decimal-pad"
        />
        {modalMode === 'asset' ? (
          <View style={[styles.row, { gap: spacing.xs }]}>
            {LIQUIDITY_OPTIONS.map((liq) => {
              const active = liquidityType === liq;
              return (
                <Pressable
                  key={liq}
                  accessibilityRole="button"
                  onPress={() => setLiquidityType(liq)}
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
                    {liquidityLabel(liq)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <FormInput
            label={t('assets.interestRate')}
            value={interestRate}
            onChangeText={setInterestRate}
            keyboardType="decimal-pad"
            placeholder="e.g. 10.5"
          />
        )}

        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <PrimaryButton
            label={t('common.cancel')}
            variant="secondary"
            onPress={closeModal}
            style={{ flex: 1 }}
          />
          <PrimaryButton label={t('common.save')} onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </BottomSheetModal>

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={t('common.confirmDeleteTitle')}
        message={t('common.confirmDeleteMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </ScreenContainer>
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
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 6,
  },
  catIconBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
