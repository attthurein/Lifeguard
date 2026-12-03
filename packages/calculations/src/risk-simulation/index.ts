import type { ScenarioType } from '@lifeguard/contracts';
import {
  divideRoundHalfUp,
  formatExactRatio,
  InvalidMonetaryInputError,
} from '../money';

export const RISK_SIMULATION_VERSION = '1.0.0' as const;

export interface RiskSimulationInput {
  scenarioType: ScenarioType;
  currencyCode: string;
  baselineMonthlyIncomeMinor: bigint;
  monthlyHouseholdExpensesMinor: bigint;
  availableLiquidSavingsMinor: bigint;
  /** Percentage of baseline income lost (0 to 100) */
  incomeReductionPct: number;
  /** Duration of scenario in months (>= 1) */
  durationMonths: number;
  /** Additional one-time emergency cost (e.g. medical bill) */
  oneTimeCostMinor?: bigint;
  /** Optional continuing secondary/other monthly household income */
  otherMonthlyIncomeMinor?: bigint;
  /** Optional user-entered expected insurance/protection payout (never auto-assumed) */
  userEnteredProtectionCoverageMinor?: bigint;
}

export interface TimelinePoint {
  month: number;
  remainingSavingsMinor: bigint;
  cumulativeShortfallMinor: bigint;
}

export interface RiskSimulationResult {
  calculationVersion: typeof RISK_SIMULATION_VERSION;
  isEstimate: true;
  scenarioType: ScenarioType;
  currencyCode: string;
  projectedMonthlyIncomeMinor: bigint;
  monthlyExpensesMinor: bigint;
  projectedMonthlyCashflowMinor: bigint;
  monthlyDeficitMinor: bigint;
  startingLiquidPoolMinor: bigint;
  /** Exact decimal runway in months (e.g. "4.5"), "sustainable" if no deficit, or "0.0" if depleted immediately */
  estimatedRunwayMonths: string;
  totalDurationNeedMinor: bigint;
  fundingGapMinor: bigint;
  depletionTimeline: TimelinePoint[];
  assumptions: string[];
}

export function runRiskSimulation(input: RiskSimulationInput): RiskSimulationResult {
  const {
    scenarioType,
    currencyCode,
    baselineMonthlyIncomeMinor,
    monthlyHouseholdExpensesMinor,
    availableLiquidSavingsMinor,
    incomeReductionPct,
    durationMonths,
    oneTimeCostMinor = 0n,
    otherMonthlyIncomeMinor = 0n,
    userEnteredProtectionCoverageMinor = 0n,
  } = input;

  if (!Number.isInteger(incomeReductionPct) || incomeReductionPct < 0 || incomeReductionPct > 100) {
    throw new InvalidMonetaryInputError(
      `incomeReductionPct must be an integer between 0 and 100, got ${incomeReductionPct}`
    );
  }
  if (!Number.isInteger(durationMonths) || durationMonths <= 0) {
    throw new InvalidMonetaryInputError(`durationMonths must be a positive integer, got ${durationMonths}`);
  }
  if (
    baselineMonthlyIncomeMinor < 0n ||
    monthlyHouseholdExpensesMinor < 0n ||
    availableLiquidSavingsMinor < 0n ||
    oneTimeCostMinor < 0n ||
    otherMonthlyIncomeMinor < 0n ||
    userEnteredProtectionCoverageMinor < 0n
  ) {
    throw new InvalidMonetaryInputError('Simulation monetary inputs cannot be negative');
  }

  const remainingIncomePct = BigInt(100 - incomeReductionPct);
  const reducedPrimaryIncome = divideRoundHalfUp(
    baselineMonthlyIncomeMinor * remainingIncomePct,
    100n
  );
  const projectedMonthlyIncomeMinor = reducedPrimaryIncome + otherMonthlyIncomeMinor;
  const projectedMonthlyCashflowMinor =
    projectedMonthlyIncomeMinor - monthlyHouseholdExpensesMinor;
  const monthlyDeficitMinor =
    projectedMonthlyCashflowMinor < 0n ? -projectedMonthlyCashflowMinor : 0n;

  // Starting pool includes liquid savings + explicit user-entered protection payout, minus upfront one-time emergency cost
  const grossPoolMinor = availableLiquidSavingsMinor + userEnteredProtectionCoverageMinor;
  const netPoolAfterUpfront = grossPoolMinor - oneTimeCostMinor;
  const startingLiquidPoolMinor = netPoolAfterUpfront > 0n ? netPoolAfterUpfront : 0n;
  const immediateUpfrontShortfall = netPoolAfterUpfront < 0n ? -netPoolAfterUpfront : 0n;

  let estimatedRunwayMonths: string;
  if (immediateUpfrontShortfall > 0n) {
    estimatedRunwayMonths = '0.0';
  } else if (monthlyDeficitMinor === 0n) {
    estimatedRunwayMonths = 'sustainable';
  } else {
    estimatedRunwayMonths = formatExactRatio(startingLiquidPoolMinor, monthlyDeficitMinor, 1);
  }

  const totalDurationNeedMinor = oneTimeCostMinor + monthlyDeficitMinor * BigInt(durationMonths);
  const fundingGapMinor =
    totalDurationNeedMinor > grossPoolMinor ? totalDurationNeedMinor - grossPoolMinor : 0n;

  const depletionTimeline: TimelinePoint[] = [];
  let runningPool = netPoolAfterUpfront;
  for (let m = 1; m <= durationMonths; m++) {
    runningPool -= monthlyDeficitMinor;
    depletionTimeline.push({
      month: m,
      remainingSavingsMinor: runningPool > 0n ? runningPool : 0n,
      cumulativeShortfallMinor: runningPool < 0n ? -runningPool : 0n,
    });
  }

  const assumptions: string[] = [
    'This simulation is an estimate based strictly on user-entered inputs, not a guaranteed prediction.',
    `Primary income reduced by ${incomeReductionPct}% for ${durationMonths} month(s).`,
    'Only liquid savings are included; illiquid property and vehicles are excluded.',
  ];
  if (oneTimeCostMinor > 0n) {
    assumptions.push('One-time emergency cost is deducted at the start of the scenario.');
  }
  if (userEnteredProtectionCoverageMinor > 0n) {
    assumptions.push(
      'Includes user-entered protection/insurance estimate; actual policy payouts are not guaranteed.'
    );
  } else {
    assumptions.push('No automatic insurance payout is assumed.');
  }

  return {
    calculationVersion: RISK_SIMULATION_VERSION,
    isEstimate: true,
    scenarioType,
    currencyCode,
    projectedMonthlyIncomeMinor,
    monthlyExpensesMinor: monthlyHouseholdExpensesMinor,
    projectedMonthlyCashflowMinor,
    monthlyDeficitMinor,
    startingLiquidPoolMinor,
    estimatedRunwayMonths,
    totalDurationNeedMinor,
    fundingGapMinor,
    depletionTimeline,
    assumptions,
  };
}
