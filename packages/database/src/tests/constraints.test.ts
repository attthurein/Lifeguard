import { describe, expect, it } from 'vitest';
import { bootstrapDatabase } from '../bootstrap';
import { NodeSqliteAdapter } from '../connection/nodeSqliteAdapter';
import { ExpenseRepository } from '../repositories/expense.repository';
import { HouseholdRepository } from '../repositories/household.repository';
import { IncomeRepository } from '../repositories/income.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { ProtectionRepository } from '../repositories/protection.repository';
import { ScenarioRepository } from '../repositories/scenario.repository';

describe('database constraints & referential integrity', () => {
  it('enforces CHECK constraints, foreign keys, idempotency, and safe category deletion', () => {
    const db = new NodeSqliteAdapter(':memory:');
    try {
      bootstrapDatabase(db);

      const profileRepo = new ProfileRepository(db);
      const householdRepo = new HouseholdRepository(db);
      const incomeRepo = new IncomeRepository(db);
      const expenseRepo = new ExpenseRepository(db);
      const protectionRepo = new ProtectionRepository(db);
      const scenarioRepo = new ScenarioRepository(db);

      // Security rule: never allow keys/PINs in app_settings
      expect(() => profileRepo.setSetting('s1', 'database_key', 'secret')).toThrow();
      expect(() => profileRepo.setSetting('s2', 'pin', '1234')).toThrow();

      const hh = householdRepo.createHousehold({
        id: '11111111-1111-4111-8111-111111111111',
        name: 'My Family',
        currencyCode: 'MMK',
      });

      // Reject unknown currency FK
      expect(() =>
        incomeRepo.createSource({
          id: '22222222-2222-4222-8222-222222222221',
          householdId: hh.id,
          name: 'Bad Currency',
          incomeType: 'salary',
          amountMinor: 100000,
          currencyCode: 'ZZZ',
          frequency: 'monthly',
        })
      ).toThrow();

      // Reject amount_minor <= 0
      expect(() =>
        incomeRepo.createSource({
          id: '22222222-2222-4222-8222-222222222222',
          householdId: hh.id,
          name: 'Zero Salary',
          incomeType: 'salary',
          amountMinor: 0,
          currencyCode: 'MMK',
          frequency: 'monthly',
        })
      ).toThrow();

      // Reject target_months <= 0
      expect(() =>
        protectionRepo.upsertEmergencyFundSettings({
          id: '33333333-3333-4333-8333-333333333331',
          householdId: hh.id,
          targetMonths: 0,
          targetCurrency: 'MMK',
        })
      ).toThrow();

      // Reject income_reduction_pct > 100
      expect(() =>
        scenarioRepo.createScenario({
          id: '44444444-4444-4444-8444-444444444441',
          householdId: hh.id,
          scenarioType: 'job_loss',
          title: 'Invalid Pct',
          incomeReductionPct: 120,
          durationMonths: 6,
          currencyCode: 'MMK',
          assumptionsJson: '{}',
        })
      ).toThrow();

      // Idempotent recurring occurrence_key prevents duplicate expenses
      const foodCatId = '00000000-0000-4000-8000-000000000002';
      const exp = expenseRepo.createExpense({
        id: '55555555-5555-4555-8555-555555555551',
        householdId: hh.id,
        categoryId: foodCatId,
        description: 'Monthly Groceries',
        amountMinor: 25000000,
        currencyCode: 'MMK',
        expenseDate: '2026-12-03',
        expenseType: 'essential',
        occurrenceKey: 'rule-1:2026-12',
      });

      expect(() =>
        expenseRepo.createExpense({
          id: '55555555-5555-4555-8555-555555555552',
          householdId: hh.id,
          categoryId: foodCatId,
          description: 'Duplicate Groceries',
          amountMinor: 25000000,
          currencyCode: 'MMK',
          expenseDate: '2026-12-03',
          expenseType: 'essential',
          occurrenceKey: 'rule-1:2026-12',
        })
      ).toThrow();

      // Deleting a category must NOT delete historical expenses (sets category_id to NULL)
      expenseRepo.deleteCategory(foodCatId);
      const remaining = expenseRepo.listExpenses(hh.id);
      expect(remaining).toHaveLength(1);
      expect(remaining[0]?.id).toBe(exp.id);
      expect(remaining[0]?.category_id).toBeNull();
    } finally {
      db.close();
    }
  });
});
