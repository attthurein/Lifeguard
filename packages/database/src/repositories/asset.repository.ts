import type { LiquidityType } from '@lifeguard/contracts';
import type { DatabaseAdapter } from '../connection/types';

export type AssetType =
  | 'cash'
  | 'bank_savings'
  | 'fixed_deposit'
  | 'property'
  | 'vehicle'
  | 'business'
  | 'investment'
  | 'other';

export interface AssetRecord {
  id: string;
  household_id: string;
  name: string;
  asset_type: AssetType;
  estimated_value_minor: number;
  currency_code: string;
  liquidity_type: LiquidityType;
  estimated_sale_minor: number | null;
  valuation_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export class AssetRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  createAsset(input: {
    id: string;
    householdId: string;
    name: string;
    assetType: AssetType;
    estimatedValueMinor: number;
    currencyCode: string;
    liquidityType: LiquidityType;
    estimatedSaleMinor?: number | null;
    valuationDate?: string | null;
    notes?: string | null;
  }): AssetRecord {
    const now = new Date().toISOString();
    this.db.execute(
      `INSERT INTO assets
       (id, household_id, name, asset_type, estimated_value_minor, currency_code, liquidity_type, estimated_sale_minor, valuation_date, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.householdId,
        input.name,
        input.assetType,
        input.estimatedValueMinor,
        input.currencyCode,
        input.liquidityType,
        input.estimatedSaleMinor ?? null,
        input.valuationDate ?? null,
        input.notes ?? null,
        now,
        now,
      ]
    );
    return this.db.execute<AssetRecord>('SELECT * FROM assets WHERE id = ?', [input.id]).rows[0]!;
  }

  listAssets(householdId: string, liquidityType?: LiquidityType): AssetRecord[] {
    if (liquidityType) {
      return this.db.execute<AssetRecord>(
        'SELECT * FROM assets WHERE household_id = ? AND liquidity_type = ? ORDER BY created_at DESC',
        [householdId, liquidityType]
      ).rows;
    }
    return this.db.execute<AssetRecord>(
      'SELECT * FROM assets WHERE household_id = ? ORDER BY created_at DESC',
      [householdId]
    ).rows;
  }
}
