import type { LiquidityType } from '@lifeguard/contracts';

export interface AssetCategoryMeta {
  key: string;
  defaultLiquidity: LiquidityType;
  iconName: string;
  tintColor: string;
  tintBg: string;
}

export interface LiabilityCategoryMeta {
  key: string;
  iconName: string;
  tintColor: string;
  tintBg: string;
}

export const ASSET_CATEGORIES: readonly AssetCategoryMeta[] = [
  {
    key: 'cash_bank',
    defaultLiquidity: 'liquid',
    iconName: 'landmark',
    tintColor: '#38D9A9',
    tintBg: 'rgba(56, 217, 169, 0.16)',
  },
  {
    key: 'gold_jewelry',
    defaultLiquidity: 'semi_liquid',
    iconName: 'coins',
    tintColor: '#FFB454',
    tintBg: 'rgba(255, 180, 84, 0.16)',
  },
  {
    key: 'investments',
    defaultLiquidity: 'semi_liquid',
    iconName: 'trending-up',
    tintColor: '#73A9FF',
    tintBg: 'rgba(115, 169, 255, 0.16)',
  },
  {
    key: 'property',
    defaultLiquidity: 'illiquid',
    iconName: 'home',
    tintColor: '#A78BFA',
    tintBg: 'rgba(167, 139, 250, 0.16)',
  },
  {
    key: 'vehicle',
    defaultLiquidity: 'illiquid',
    iconName: 'car',
    tintColor: '#60A5FA',
    tintBg: 'rgba(96, 165, 250, 0.16)',
  },
  {
    key: 'business',
    defaultLiquidity: 'illiquid',
    iconName: 'store',
    tintColor: '#F472B6',
    tintBg: 'rgba(244, 114, 182, 0.16)',
  },
  {
    key: 'other_asset',
    defaultLiquidity: 'illiquid',
    iconName: 'wallet',
    tintColor: '#A9BDD9',
    tintBg: 'rgba(169, 189, 217, 0.16)',
  },
] as const;

export const LIABILITY_CATEGORIES: readonly LiabilityCategoryMeta[] = [
  {
    key: 'housing_loan',
    iconName: 'home',
    tintColor: '#FF647C',
    tintBg: 'rgba(255, 100, 124, 0.16)',
  },
  {
    key: 'vehicle_loan',
    iconName: 'car',
    tintColor: '#FFB454',
    tintBg: 'rgba(255, 180, 84, 0.16)',
  },
  {
    key: 'credit_card',
    iconName: 'credit-card',
    tintColor: '#FB923C',
    tintBg: 'rgba(251, 146, 60, 0.16)',
  },
  {
    key: 'personal_loan',
    iconName: 'wallet',
    tintColor: '#A78BFA',
    tintBg: 'rgba(167, 139, 250, 0.16)',
  },
  {
    key: 'business_loan',
    iconName: 'store',
    tintColor: '#73A9FF',
    tintBg: 'rgba(115, 169, 255, 0.16)',
  },
  {
    key: 'other_debt',
    iconName: 'tag',
    tintColor: '#A9BDD9',
    tintBg: 'rgba(169, 189, 217, 0.16)',
  },
] as const;

export function getAssetCategoryMeta(key?: string, fallbackLiquidity?: LiquidityType): AssetCategoryMeta {
  if (key) {
    const found = ASSET_CATEGORIES.find((c) => c.key === key);
    if (found) return found;
  }
  if (fallbackLiquidity === 'liquid') return ASSET_CATEGORIES[0]!;
  if (fallbackLiquidity === 'semi_liquid') return ASSET_CATEGORIES[1]!;
  return ASSET_CATEGORIES[ASSET_CATEGORIES.length - 1]!;
}

export function getLiabilityCategoryMeta(key?: string): LiabilityCategoryMeta {
  if (key) {
    const found = LIABILITY_CATEGORIES.find((c) => c.key === key);
    if (found) return found;
  }
  return LIABILITY_CATEGORIES[LIABILITY_CATEGORIES.length - 1]!;
}
