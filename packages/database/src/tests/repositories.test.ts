import { describe, expect, it } from 'vitest';
import { bootstrapDatabase } from '../bootstrap';
import { NodeSqliteAdapter } from '../connection/nodeSqliteAdapter';
import { AssetRepository } from '../repositories/asset.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { ExpenseRepository } from '../repositories/expense.repository';
import { HouseholdRepository } from '../repositories/household.repository';
import { IncomeRepository } from '../repositories/income.repository';
import { LiabilityRepository } from '../repositories/liability.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { ProtectionRepository } from '../repositories/protection.repository';
import { ScenarioRepository } from '../repositories/scenario.repository';

describe('typed repository layer end-to-end', () => {
  it('persists and queries all core financial protection entities offline', () => {
    const db = new NodeSqliteAdapter(':memory:');
    try {
      bootstrapDatabase(db);

      const profileRepo = new ProfileRepository(db);
      const householdRepo = new HouseholdRepository(db);
      const incomeRepo = new IncomeRepository(db);
      const expenseRepo = new ExpenseRepository(db);
      const assetRepo = new AssetRepository(db);
      const liabilityRepo = new LiabilityRepository(db);
      const protectionRepo = new ProtectionRepository(db);
      const scenarioRepo = new ScenarioRepository(db);
      const auditRepo = new AuditRepository(db);

      profileRepo.setSetting('set-1', 'theme', 'dark');
      expect(profileRepo.getSetting('theme')).toBe('dark');

      const profile = profileRepo.upsertProfile({
        id: '10000000-0000-4000-8000-000000000001',
        displayName: 'Aung Aung',
        countryCode: 'MM',
        preferredCurrency: 'MMK',
        preferredLanguage: 'my',
        timezone: 'Asia/Yangon',
      });
      expect(profile.preferred_language).toBe('my');

      const hh = householdRepo.createHousehold({
        id: '20000000-0000-4000-8000-000000000001',
        name: 'Aung Family',
        currencyCode: 'MMK',
      });
      householdRepo.addMember({
        id: '20000000-0000-4000-8000-000000000002',
        householdId: hh.id,
        displayName: 'Su Su',
        relationship: 'spouse',
        isDependent: true,
        monthlySupportMinor: 30000000,
        currencyCode: 'MMK',
      });
      expect(householdRepo.listMembers(hh.id)).toHaveLength(1);

      const salary = incomeRepo.createSource({
        id: '30000000-0000-4000-8000-000000000001',
        householdId: hh.id,
        name: 'Main Salary',
        incomeType: 'salary',
        amountMinor: 150000000,
        currencyCode: 'MMK',
        frequency: 'monthly',
      });
      incomeRepo.recordTransaction({
        id: '30000000-0000-4000-8000-000000000002',
        householdId: hh.id,
        incomeSourceId: salary.id,
        description: 'December Salary',
        amountMinor: 150000000,
        currencyCode: 'MMK',
        transactionDate: '2026-12-01',
      });
      expect(incomeRepo.listTransactions(hh.id)).toHaveLength(1);

      expenseRepo.createExpense({
        id: '40000000-0000-4000-8000-000000000001',
        householdId: hh.id,
        categoryId: '00000000-0000-4000-8000-000000000001',
        description: 'House Rent',
        amountMinor: 40000000,
        currencyCode: 'MMK',
        expenseDate: '2026-12-02',
        expenseType: 'essential',
      });
      expect(expenseRepo.listExpenses(hh.id)).toHaveLength(1);

      assetRepo.createAsset({
        id: '50000000-0000-4000-8000-000000000001',
        householdId: hh.id,
        name: 'Emergency Bank Savings',
        assetType: 'bank_savings',
        estimatedValueMinor: 300000000,
        currencyCode: 'MMK',
        liquidityType: 'liquid',
      });
      assetRepo.createAsset({
        id: '50000000-0000-4000-8000-000000000002',
        householdId: hh.id,
        name: 'Family Apartment',
        assetType: 'property',
        estimatedValueMinor: 8000000000,
        currencyCode: 'MMK',
        liquidityType: 'illiquid',
        estimatedSaleMinor: 7200000000,
      });
      expect(assetRepo.listAssets(hh.id, 'liquid')).toHaveLength(1);
      expect(assetRepo.listAssets(hh.id, 'illiquid')).toHaveLength(1);

      liabilityRepo.createLiability({
        id: '60000000-0000-4000-8000-000000000001',
        householdId: hh.id,
        name: 'Home Loan',
        liabilityType: 'housing_loan',
        outstandingMinor: 2000000000,
        currencyCode: 'MMK',
        monthlyPaymentMinor: 25000000,
        interestRateDecimal: '10.5',
      });
      expect(liabilityRepo.listLiabilities(hh.id)).toHaveLength(1);

      const ef = protectionRepo.upsertEmergencyFundSettings({
        id: '70000000-0000-4000-8000-000000000001',
        householdId: hh.id,
        targetMonths: 6,
        targetCurrency: 'MMK',
      });
      expect(ef.target_months).toBe(6);

      protectionRepo.createPolicy({
        id: '70000000-0000-4000-8000-000000000002',
        householdId: hh.id,
        providerName: 'Local Insurer',
        policyName: 'Family Health Plan',
        coverageType: 'health',
        coverageAmountMinor: 1000000000,
        currencyCode: 'MMK',
        premiumMinor: 5000000,
        premiumFrequency: 'yearly',
      });
      expect(protectionRepo.listPolicies(hh.id)).toHaveLength(1);

      const scenario = scenarioRepo.createScenario({
        id: '80000000-0000-4000-8000-000000000001',
        householdId: hh.id,
        scenarioType: 'job_loss',
        title: '6-Month Job Loss',
        incomeReductionPct: 100,
        durationMonths: 6,
        currencyCode: 'MMK',
        assumptionsJson: JSON.stringify({ essentialOnly: true }),
      });
      scenarioRepo.appendResult({
        id: '80000000-0000-4000-8000-000000000002',
        scenarioId: scenario.id,
        calculationVersion: '1.0.0',
        monthlyIncomeMinor: 0,
        monthlyExpensesMinor: 50000000,
        availableSavingsMinor: 300000000,
        estimatedRunwayMonths: '6.0',
        fundingGapMinor: 0,
        resultsJson: JSON.stringify({ isEstimate: true }),
        assumptionsSnapshotJson: JSON.stringify({ essentialOnly: true }),
      });
      scenarioRepo.appendResult({
        id: '80000000-0000-4000-8000-000000000003',
        scenarioId: scenario.id,
        calculationVersion: '1.0.0',
        monthlyIncomeMinor: 0,
        monthlyExpensesMinor: 60000000,
        availableSavingsMinor: 300000000,
        estimatedRunwayMonths: '5.0',
        fundingGapMinor: 60000000,
        resultsJson: JSON.stringify({ isEstimate: true }),
        assumptionsSnapshotJson: JSON.stringify({ essentialOnly: false }),
      });
      // Append-only: both snapshots preserved
      expect(scenarioRepo.listResults(scenario.id)).toHaveLength(2);

      auditRepo.record({
        id: '90000000-0000-4000-8000-000000000001',
        entityType: 'financial_scenarios',
        entityId: scenario.id,
        action: 'create',
        changeSummary: 'Created job_loss scenario',
      });
      expect(auditRepo.listByEntity('financial_scenarios', scenario.id)).toHaveLength(1);
    } finally {
      db.close();
    }
  });
});
