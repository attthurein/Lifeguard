import React, { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { EmergencyFundView } from '../../src/features/protection/EmergencyFundView';
import { InsuranceView } from '../../src/features/protection/InsuranceView';
import {
  ProtectionTabs,
  type ProtectionSubTab,
} from '../../src/features/protection/ProtectionTabs';
import { RiskSimulatorView } from '../../src/features/protection/RiskSimulatorView';
import { computeFinancialSnapshot } from '../../src/services/financialSnapshot';
import { useFinancialStore } from '../../src/store/useFinancialStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function ProtectionScreen() {
  const { colors, typography } = useTheme();
  const { t } = useTranslation();

  const currencyCode = useFinancialStore((s) => s.currencyCode);
  const emergencyTargetMonths = useFinancialStore((s) => s.emergencyTargetMonths);
  const incomes = useFinancialStore((s) => s.incomes);
  const expenses = useFinancialStore((s) => s.expenses);
  const assets = useFinancialStore((s) => s.assets);
  const liabilities = useFinancialStore((s) => s.liabilities);

  const [subTab, setSubTab] = useState<ProtectionSubTab>('emergency');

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

  return (
    <ScreenContainer
      header={
        <>
          <Text style={[typography.heading2, { color: colors.textPrimary }]}>
            {t('protection.title')}
          </Text>
          <ProtectionTabs activeTab={subTab} onChange={setSubTab} />
        </>
      }
    >
      {subTab === 'emergency' && <EmergencyFundView snapshot={snapshot} />}
      {subTab === 'simulator' && <RiskSimulatorView snapshot={snapshot} />}
      {subTab === 'insurance' && <InsuranceView />}
    </ScreenContainer>
  );
}
