import type { SupportedCurrencyCode } from '@lifeguard/contracts';

export interface PaymentAccountItem {
  id: string;
  key: string;
  label?: string; // used for user-created custom accounts/wallets
  iconName: string;
  tintColor: string;
  tintBg: string;
  isSystem: boolean;
}

export const DEFAULT_ACCOUNTS: readonly PaymentAccountItem[] = [
  {
    id: 'acc-cash',
    key: 'cash',
    iconName: 'banknote',
    tintColor: '#38D9A9',
    tintBg: 'rgba(56, 217, 169, 0.16)',
    isSystem: true,
  },
  {
    id: 'acc-bank',
    key: 'bank',
    iconName: 'landmark',
    tintColor: '#73A9FF',
    tintBg: 'rgba(115, 169, 255, 0.16)',
    isSystem: true,
  },
  {
    id: 'acc-kpay',
    key: 'kpay',
    iconName: 'smartphone',
    tintColor: '#60A5FA',
    tintBg: 'rgba(96, 165, 250, 0.16)',
    isSystem: true,
  },
  {
    id: 'acc-wavepay',
    key: 'wavepay',
    iconName: 'smartphone',
    tintColor: '#FACC15',
    tintBg: 'rgba(250, 204, 21, 0.16)',
    isSystem: true,
  },
  {
    id: 'acc-other',
    key: 'other',
    iconName: 'wallet',
    tintColor: '#A9BDD9',
    tintBg: 'rgba(169, 189, 217, 0.16)',
    isSystem: true,
  },
] as const;

export const DEFAULT_ACCOUNT_KEY = 'cash';

export interface AccountBalanceSummary {
  account: PaymentAccountItem;
  incomeMinor: bigint;
  expenseMinor: bigint;
  balanceMinor: bigint;
}

/**
 * Pure BigInt calculation of net balance per payment account/wallet for the selected currency.
 * Legacy transactions without an accountId default safely to 'cash'.
 * Internal transfers move balance from fromAccountId -> toAccountId without affecting income/expense totals.
 */
export function calculateAccountBalances(
  accounts: readonly PaymentAccountItem[],
  incomes: readonly { accountId?: string; amountMinor: bigint; currencyCode: SupportedCurrencyCode }[],
  expenses: readonly { accountId?: string; amountMinor: bigint; currencyCode: SupportedCurrencyCode }[],
  currencyCode: SupportedCurrencyCode,
  transfers: readonly {
    fromAccountId: string;
    toAccountId: string;
    amountMinor: bigint;
    currencyCode: SupportedCurrencyCode;
  }[] = []
): AccountBalanceSummary[] {
  const incomeTotals = new Map<string, bigint>();
  const expenseTotals = new Map<string, bigint>();
  const transferNet = new Map<string, bigint>();

  for (const inc of incomes) {
    if (inc.currencyCode !== currencyCode) continue;
    const key = inc.accountId || DEFAULT_ACCOUNT_KEY;
    incomeTotals.set(key, (incomeTotals.get(key) ?? 0n) + inc.amountMinor);
  }

  for (const exp of expenses) {
    if (exp.currencyCode !== currencyCode) continue;
    const key = exp.accountId || DEFAULT_ACCOUNT_KEY;
    expenseTotals.set(key, (expenseTotals.get(key) ?? 0n) + exp.amountMinor);
  }

  for (const tr of transfers) {
    if (tr.currencyCode !== currencyCode) continue;
    transferNet.set(tr.fromAccountId, (transferNet.get(tr.fromAccountId) ?? 0n) - tr.amountMinor);
    transferNet.set(tr.toAccountId, (transferNet.get(tr.toAccountId) ?? 0n) + tr.amountMinor);
  }

  return accounts.map((account) => {
    const incomeMinor = incomeTotals.get(account.key) ?? 0n;
    const expenseMinor = expenseTotals.get(account.key) ?? 0n;
    const trDelta = transferNet.get(account.key) ?? 0n;
    return {
      account,
      incomeMinor,
      expenseMinor,
      balanceMinor: incomeMinor - expenseMinor + trDelta,
    };
  });
}
