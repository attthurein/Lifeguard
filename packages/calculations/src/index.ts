export const CALCULATION_ENGINE_VERSION = '1.0.0' as const;

export interface CalculationEnvelope<T> {
  calculationVersion: typeof CALCULATION_ENGINE_VERSION;
  isEstimate: true;
  assumptions: string[];
  result: T;
}

export * from './assets';
export * from './cashflow';
export * from './emergency-fund';
export * from './money';
export * from './risk-simulation';
