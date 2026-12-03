import type { SupportedCurrencyCode } from '@lifeguard/contracts';
import type {
  LocalAssetItem,
  LocalExpenseItem,
  LocalIncomeItem,
  LocalLiabilityItem,
  LocalTransferItem,
} from '../store/useFinancialStore';
import { getMonthKey, isDateInRange } from '../utils/analytics';
import { formatMinorAmount } from '../utils/formatMoney';
import { computeSavingsGoalProgress, type SavingsGoalItem } from '../utils/planning';

export interface MonthlyReportInput {
  displayName: string;
  householdName: string;
  periodLabel: string;
  monthKey?: string | null; // YYYY-MM or null for All Time
  startDate?: string | null; // YYYY-MM-DD (takes precedence over monthKey when set)
  endDate?: string | null; // YYYY-MM-DD
  currencyCode: SupportedCurrencyCode;
  incomes: readonly LocalIncomeItem[];
  expenses: readonly LocalExpenseItem[];
  transfers: readonly LocalTransferItem[];
  assets: readonly LocalAssetItem[];
  liabilities: readonly LocalLiabilityItem[];
  savingsGoals: readonly SavingsGoalItem[];
}

export interface ReportExportResult {
  exported: boolean;
  method: 'web-download' | 'web-print' | 'native-share' | 'native-local' | 'none';
  uri?: string;
}

export interface NativeReportExportAdapter {
  writeAndShare(filename: string, content: string, mimeType: string): Promise<ReportExportResult>;
}

/**
 * Escapes a CSV cell per RFC-4180 and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function filterByPeriod<T extends { currencyCode: SupportedCurrencyCode; date: string }>(
  items: readonly T[],
  currencyCode: SupportedCurrencyCode,
  monthKey?: string | null,
  startDate?: string | null,
  endDate?: string | null
): T[] {
  return items.filter((item) => {
    if (item.currencyCode !== currencyCode) return false;
    if (startDate || endDate) {
      return isDateInRange(item.date, startDate, endDate);
    }
    if (monthKey) {
      return getMonthKey(item.date) === monthKey;
    }
    return true;
  });
}

/**
 * Generates an Excel-ready UTF-8 (with BOM) CSV report for the selected period.
 */
export function generateMonthlyCsvReport(input: MonthlyReportInput): string {
  const incomes = filterByPeriod(
    input.incomes,
    input.currencyCode,
    input.monthKey,
    input.startDate,
    input.endDate
  );
  const expenses = filterByPeriod(
    input.expenses,
    input.currencyCode,
    input.monthKey,
    input.startDate,
    input.endDate
  );
  const transfers = filterByPeriod(
    input.transfers,
    input.currencyCode,
    input.monthKey,
    input.startDate,
    input.endDate
  );

  const rows: string[][] = [
    ['Date', 'Type', 'Title', 'Category / Route', 'Account', 'Essential / Discretionary', 'Amount', 'Currency'],
  ];

  type SortableRow = { sortDate: string; cols: string[] };
  const entries: SortableRow[] = [];

  for (const inc of incomes) {
    entries.push({
      sortDate: inc.date,
      cols: [
        inc.date,
        'Income',
        inc.name,
        inc.incomeType,
        inc.accountId || 'cash',
        '',
        formatMinorAmount(inc.amountMinor, inc.currencyCode),
        inc.currencyCode,
      ],
    });
  }

  for (const exp of expenses) {
    entries.push({
      sortDate: exp.date,
      cols: [
        exp.date,
        'Expense',
        exp.description,
        exp.category,
        exp.accountId || 'cash',
        exp.expenseType,
        formatMinorAmount(-exp.amountMinor, exp.currencyCode),
        exp.currencyCode,
      ],
    });
  }

  for (const tr of transfers) {
    entries.push({
      sortDate: tr.date,
      cols: [
        tr.date,
        'Transfer',
        tr.note || `${tr.fromAccountId} -> ${tr.toAccountId}`,
        `${tr.fromAccountId} -> ${tr.toAccountId}`,
        tr.fromAccountId,
        '',
        formatMinorAmount(tr.amountMinor, tr.currencyCode),
        tr.currencyCode,
      ],
    });
  }

  entries.sort((a, b) => b.sortDate.localeCompare(a.sortDate));
  for (const e of entries) {
    rows.push(e.cols);
  }

  const csvBody = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  return `\uFEFF${csvBody}`;
}

/**
 * Generates a self-contained, print-ready HTML financial statement suitable for PDF export.
 */
export function generateMonthlyHtmlReport(input: MonthlyReportInput): string {
  const incomes = filterByPeriod(
    input.incomes,
    input.currencyCode,
    input.monthKey,
    input.startDate,
    input.endDate
  );
  const expenses = filterByPeriod(
    input.expenses,
    input.currencyCode,
    input.monthKey,
    input.startDate,
    input.endDate
  );
  const assets = input.assets.filter((a) => a.currencyCode === input.currencyCode);
  const liabilities = input.liabilities.filter((l) => l.currencyCode === input.currencyCode);
  const goals = input.savingsGoals.filter((g) => g.currencyCode === input.currencyCode);

  const totalIncome = incomes.reduce((s, i) => s + i.amountMinor, 0n);
  const totalExpenses = expenses.reduce((s, e) => s + e.amountMinor, 0n);
  const netCashflow = totalIncome - totalExpenses;
  const totalAssets = assets.reduce((s, a) => s + a.estimatedValueMinor, 0n);
  const totalLiabilities = liabilities.reduce((s, l) => s + l.outstandingMinor, 0n);
  const netWorth = totalAssets - totalLiabilities;

  const fmt = (amt: bigint) => escapeHtml(formatMinorAmount(amt, input.currencyCode));

  const txRows = [
    ...incomes.map((i) => ({
      date: i.date,
      type: 'Income',
      title: i.name,
      category: i.incomeType,
      amount: fmt(i.amountMinor),
      cls: 'pos',
    })),
    ...expenses.map((e) => ({
      date: e.date,
      type: 'Expense',
      title: e.description,
      category: `${e.category} (${e.expenseType})`,
      amount: fmt(-e.amountMinor),
      cls: 'neg',
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const txTableHtml =
    txRows.length === 0
      ? '<p class="muted">No transactions recorded for this period.</p>'
      : `<table>
          <thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr></thead>
          <tbody>
            ${txRows
              .map(
                (r) =>
                  `<tr><td>${escapeHtml(r.date)}</td><td>${escapeHtml(r.type)}</td><td>${escapeHtml(r.title)}</td><td>${escapeHtml(r.category)}</td><td class="num ${r.cls}">${r.amount}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>`;

  const goalsHtml =
    goals.length === 0
      ? ''
      : `<h2>Savings Goals</h2>
        <table>
          <thead><tr><th>Goal</th><th class="num">Saved</th><th class="num">Target</th><th class="num">Progress</th></tr></thead>
          <tbody>
            ${goals
              .map((g) => {
                const prog = computeSavingsGoalProgress(g);
                return `<tr><td>${escapeHtml(g.name)}</td><td class="num">${fmt(g.savedAmountMinor)}</td><td class="num">${fmt(g.targetAmountMinor)}</td><td class="num">${prog.progressPct}%</td></tr>`;
              })
              .join('')}
          </tbody>
        </table>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Lifeguard Finance Statement — ${escapeHtml(input.periodLabel)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 28px; line-height: 1.5; }
  h1 { margin: 0 0 4px; font-size: 22px; color: #0F172A; }
  h2 { margin: 24px 0 10px; font-size: 16px; color: #1E293B; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; }
  .muted { color: #64748B; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 18px 0; }
  .card { border: 1px solid #CBD5E1; border-radius: 10px; padding: 12px; background: #F8FAFC; }
  .card .label { font-size: 12px; color: #64748B; }
  .card .value { font-size: 16px; font-weight: 700; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
  th, td { border-bottom: 1px solid #E2E8F0; padding: 8px 6px; text-align: left; }
  th { background: #F1F5F9; font-weight: 600; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .pos { color: #059669; font-weight: 600; }
  .neg { color: #DC2626; font-weight: 600; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>
  <h1>Lifeguard Finance — Financial Statement</h1>
  <div class="muted">${escapeHtml(input.displayName || input.householdName)} • Period: ${escapeHtml(input.periodLabel)} • Currency: ${escapeHtml(input.currencyCode)}</div>

  <div class="grid">
    <div class="card"><div class="label">Total Income</div><div class="value pos">${fmt(totalIncome)}</div></div>
    <div class="card"><div class="label">Total Expenses</div><div class="value neg">${fmt(totalExpenses)}</div></div>
    <div class="card"><div class="label">Net Cash Flow</div><div class="value">${fmt(netCashflow)}</div></div>
    <div class="card"><div class="label">Total Assets</div><div class="value">${fmt(totalAssets)}</div></div>
    <div class="card"><div class="label">Total Liabilities</div><div class="value">${fmt(totalLiabilities)}</div></div>
    <div class="card"><div class="label">Estimated Net Worth</div><div class="value">${fmt(netWorth)}</div></div>
  </div>

  ${goalsHtml}

  <h2>Transactions (${escapeHtml(input.periodLabel)})</h2>
  ${txTableHtml}
</body>
</html>`;
}

function isWebRuntime(): boolean {
  const g = globalThis as unknown as { document?: unknown; window?: unknown };
  return Boolean(g.document && g.window);
}

function isNodeTestRuntime(): boolean {
  return (
    typeof process !== 'undefined' &&
    Boolean(process.versions?.node) &&
    typeof (globalThis as unknown as { navigator?: { product?: string } }).navigator?.product !==
      'string'
  );
}

function triggerWebTextDownload(content: string, filename: string, mimeType: string): boolean {
  const g = globalThis as unknown as {
    document?: {
      createElement(tag: string): { href: string; download: string; click(): void };
      body: { appendChild(el: unknown): void; removeChild(el: unknown): void };
    };
    Blob?: new (parts: string[], options?: { type: string }) => unknown;
    URL?: { createObjectURL(blob: unknown): string; revokeObjectURL(url: string): void };
  };
  if (!g.document || !g.Blob || !g.URL) return false;
  const blob = new g.Blob([content], { type: mimeType });
  const url = g.URL.createObjectURL(blob);
  const a = g.document.createElement('a');
  a.href = url;
  a.download = filename;
  g.document.body.appendChild(a);
  a.click();
  g.document.body.removeChild(a);
  g.URL.revokeObjectURL(url);
  return true;
}

async function createNativeReportAdapter(): Promise<NativeReportExportAdapter | null> {
  if (isWebRuntime() || isNodeTestRuntime()) return null;
  try {
    const FileSystem = await import('expo-file-system');
    const Sharing = await import('expo-sharing');
    return {
      async writeAndShare(filename, content, mimeType) {
        const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
        if (!baseDir) return { exported: false, method: 'none' };
        const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
        const uri = `${baseDir}${safeName}`;
        await FileSystem.writeAsStringAsync(uri, content, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, { mimeType, dialogTitle: filename });
          return { exported: true, method: 'native-share', uri };
        }
        return { exported: true, method: 'native-local', uri };
      },
    };
  } catch {
    return null;
  }
}

export async function exportCsvReportFile(
  csvContent: string,
  filename: string,
  nativeAdapterOverride?: NativeReportExportAdapter
): Promise<ReportExportResult> {
  if (!nativeAdapterOverride && isWebRuntime()) {
    const ok = triggerWebTextDownload(csvContent, filename, 'text/csv;charset=utf-8');
    return { exported: ok, method: ok ? 'web-download' : 'none' };
  }
  const adapter = nativeAdapterOverride ?? (await createNativeReportAdapter());
  if (!adapter) return { exported: false, method: 'none' };
  return adapter.writeAndShare(filename, csvContent, 'text/csv');
}

export async function exportPrintablePdfReportFile(
  htmlContent: string,
  filename: string,
  nativeAdapterOverride?: NativeReportExportAdapter
): Promise<ReportExportResult> {
  if (!nativeAdapterOverride && isWebRuntime()) {
    const g = globalThis as unknown as {
      document?: {
        createElement(tag: string): {
          style: Record<string, string>;
          contentDocument?: { open(): void; write(html: string): void; close(): void } | null;
          contentWindow?: {
            focus(): void;
            print(): void;
            onafterprint?: (() => void) | null;
          } | null;
        };
        body: { appendChild(el: unknown): void; removeChild(el: unknown): void };
      };
    };

    if (g.document) {
      const iframe = g.document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';

      g.document.body.appendChild(iframe);
      const doc = iframe.contentDocument;
      const win = iframe.contentWindow;
      if (doc && win) {
        doc.open();
        doc.write(htmlContent);
        doc.close();

        const cleanup = () => {
          try {
            g.document?.body.removeChild(iframe);
          } catch {
            // already removed
          }
        };
        win.onafterprint = cleanup;
        setTimeout(() => {
          win.focus();
          win.print();
        }, 120);
        setTimeout(cleanup, 60_000);
        return { exported: true, method: 'web-print' };
      }
      try {
        g.document.body.removeChild(iframe);
      } catch {
        // ignore
      }
    }

    const ok = triggerWebTextDownload(htmlContent, filename, 'text/html;charset=utf-8');
    return { exported: ok, method: ok ? 'web-download' : 'none' };
  }

  const adapter = nativeAdapterOverride ?? (await createNativeReportAdapter());
  if (!adapter) return { exported: false, method: 'none' };
  return adapter.writeAndShare(filename, htmlContent, 'text/html');
}
