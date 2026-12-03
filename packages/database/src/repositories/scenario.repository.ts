import type { ScenarioType } from '@lifeguard/contracts';
import type { DatabaseAdapter } from '../connection/types';

export interface FinancialScenarioRecord {
  id: string;
  household_id: string;
  scenario_type: ScenarioType;
  title: string;
  income_reduction_pct: number;
  duration_months: number;
  one_time_cost_minor: number;
  currency_code: string;
  assumptions_json: string;
  created_at: string;
  updated_at: string;
}

export interface ScenarioResultRecord {
  id: string;
  scenario_id: string;
  calculation_version: string;
  calculated_at: string;
  monthly_income_minor: number;
  monthly_expenses_minor: number;
  available_savings_minor: number;
  estimated_runway_months: string | null;
  funding_gap_minor: number;
  results_json: string;
  assumptions_snapshot_json: string;
}

export class ScenarioRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  createScenario(input: {
    id: string;
    householdId: string;
    scenarioType: ScenarioType;
    title: string;
    incomeReductionPct: number;
    durationMonths: number;
    oneTimeCostMinor?: number;
    currencyCode: string;
    assumptionsJson: string;
  }): FinancialScenarioRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO financial_scenarios
       (id, household_id, scenario_type, title, income_reduction_pct, duration_months, one_time_cost_minor, currency_code, assumptions_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.scenarioType,
        input.title,
        input.incomeReductionPct,
        input.durationMonths,
        input.oneTimeCostMinor ?? 0,
        input.currencyCode,
        input.assumptionsJson,
        now,
        now,
      ]
    );
    return this.db.execute<FinancialScenarioRecord>(
      'SELECT * FROM financial_scenarios WHERE id = ?',
      [input.id]
    ).rows[0]!;
  }

  /**
   * Scenario results are append-only immutable snapshots.
   * Recalculation always inserts a new row rather than overwriting previous results.
   */
  appendResult(input: {
    id: string;
    scenarioId: string;
    calculationVersion: string;
    monthlyIncomeMinor: number;
    monthlyExpensesMinor: number;
    availableSavingsMinor: number;
    estimatedRunwayMonths: string | null;
    fundingGapMinor: number;
    resultsJson: string;
    assumptionsSnapshotJson: string;
  }): ScenarioResultRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO scenario_results
       (id, scenario_id, calculation_version, calculated_at, monthly_income_minor, monthly_expenses_minor, available_savings_minor, estimated_runway_months, funding_gap_minor, results_json, assumptions_snapshot_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.scenarioId,
        input.calculationVersion,
        now,
        input.monthlyIncomeMinor,
        input.monthlyExpensesMinor,
        input.availableSavingsMinor,
        input.estimatedRunwayMonths,
        input.fundingGapMinor,
        input.resultsJson,
        input.assumptionsSnapshotJson,
      ]
    );
    return this.db.execute<ScenarioResultRecord>(
      'SELECT * FROM scenario_results WHERE id = ?',
      [input.id]
    ).rows[0]!;
  }

  listResults(scenarioId: string): ScenarioResultRecord[] {
    return this.db.execute<ScenarioResultRecord>(
      'SELECT * FROM scenario_results WHERE scenario_id = ? ORDER BY calculated_at DESC',
      [scenarioId]
    ).rows;
  }
}
