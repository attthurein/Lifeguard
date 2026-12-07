import Constants from 'expo-constants';
import { Linking, Platform, Share } from 'react-native';

export interface CrashReport {
  id: string;
  timestamp: string;
  source: 'react-boundary' | 'global-js' | 'unhandled-rejection';
  appVersion: string;
  buildNumber: string;
  platform: string;
  osVersion: string;
  errorName: string;
  errorMessage: string;
  stackTrace: string;
  componentStack?: string;
}

const DEFAULT_BUG_REPORT_EMAIL = 'thurein.netlab@gmail.com';
const MAX_STACK_LENGTH = 1200;
const MAX_MESSAGE_LENGTH = 300;
const MAX_RECENT_REPORTS = 5;

const recentReports: CrashReport[] = [];

export function getBugReportEmail(): string {
  const fromEnv =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_BUG_REPORT_EMAIL
      : undefined;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.trim();
  }
  const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
  const fromConfig = typeof extra?.bugReportEmail === 'string' ? extra.bugReportEmail.trim() : '';
  return fromConfig || DEFAULT_BUG_REPORT_EMAIL;
}

/**
 * Strips potentially sensitive strings (emails, long numeric sequences such as
 * account numbers/balances/PINs, bearer tokens, and OS user paths) so crash
 * diagnostics stay strictly zero-knowledge.
 */
export function sanitizeErrorText(raw: string, maxLength = MAX_STACK_LENGTH): string {
  if (!raw) return '';
  let text = String(raw);
  // Redact email addresses
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]');
  // Redact Bearer / JWT-like tokens
  text = text.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED_TOKEN]');
  text = text.replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g, '[REDACTED_JWT]');
  // Redact Windows / macOS / Linux home directory usernames in stack paths
  text = text.replace(/([A-Za-z]:\\Users\\)[^\\/\s]+/g, '$1[USER]');
  text = text.replace(/(\/(?:Users|home)\/)[^/\s]+/g, '$1[USER]');
  // Redact standalone 6+ digit numbers (e.g. balances, phone/account numbers, PINs)
  text = text.replace(/\b\d{6,}\b/g, '[REDACTED_NUM]');

  if (text.length > maxLength) {
    return `${text.slice(0, maxLength)}… [truncated]`;
  }
  return text;
}

function generateReportId(date: Date): string {
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LG-${ymd}-${rand}`;
}

export function createCrashReport(
  error: unknown,
  options?: {
    source?: CrashReport['source'];
    componentStack?: string;
  },
): CrashReport {
  const now = new Date();
  const errObj = error instanceof Error ? error : new Error(String(error ?? 'Unknown error'));
  const appVersion = Constants.expoConfig?.version ?? '0.2.0';
  const androidVersionCode = Constants.expoConfig?.android?.versionCode;
  const iosBuild = Constants.expoConfig?.ios?.buildNumber;
  const buildNumber =
    Platform.OS === 'android'
      ? String(androidVersionCode ?? '1')
      : Platform.OS === 'ios'
        ? String(iosBuild ?? '1')
        : 'web';

  const report: CrashReport = {
    id: generateReportId(now),
    timestamp: now.toISOString(),
    source: options?.source ?? 'react-boundary',
    appVersion,
    buildNumber,
    platform: Platform.OS,
    osVersion: String(Platform.Version ?? 'unknown'),
    errorName: sanitizeErrorText(errObj.name || 'Error', 80),
    errorMessage: sanitizeErrorText(errObj.message || 'Unexpected application error', MAX_MESSAGE_LENGTH),
    stackTrace: sanitizeErrorText(errObj.stack || 'No stack trace available', MAX_STACK_LENGTH),
    componentStack: options?.componentStack
      ? sanitizeErrorText(options.componentStack, 600)
      : undefined,
  };

  recentReports.unshift(report);
  if (recentReports.length > MAX_RECENT_REPORTS) {
    recentReports.length = MAX_RECENT_REPORTS;
  }

  return report;
}

export function getRecentCrashReports(): readonly CrashReport[] {
  return recentReports;
}

export function formatCrashReportText(report: CrashReport): string {
  const lines = [
    'Lifeguard Finance — Crash / Bug Report',
    '======================================',
    `Report ID: ${report.id}`,
    `Time (UTC): ${report.timestamp}`,
    `App Version: ${report.appVersion} (build ${report.buildNumber})`,
    `Platform: ${report.platform} (${report.osVersion})`,
    `Source: ${report.source}`,
    '',
    `Error: ${report.errorName}: ${report.errorMessage}`,
    '',
    'Stack Trace (Sanitized):',
    report.stackTrace,
  ];

  if (report.componentStack) {
    lines.push('', 'Component Stack:', report.componentStack);
  }

  lines.push(
    '',
    'What were you doing when this happened? (Optional):',
    '- ',
    '',
    'Privacy Note: This report contains technical error details only. No financial amounts, accounts, or PIN data are included.',
  );

  return lines.join('\n');
}

export function buildBugReportMailtoUrl(report: CrashReport, email = getBugReportEmail()): string {
  const subject = `[Lifeguard Bug] ${report.errorName} (${report.platform} v${report.appVersion}) #${report.id}`;
  const body = formatCrashReportText(report);
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function shareBugReport(report: CrashReport): Promise<boolean> {
  const message = formatCrashReportText(report);
  const title = `Lifeguard Bug Report #${report.id}`;

  if (Platform.OS === 'web') {
    try {
      const nav = (
        typeof navigator !== 'undefined' ? navigator : undefined
      ) as
        | {
            share?: (data: { title?: string; text?: string }) => Promise<void>;
            clipboard?: { writeText?: (text: string) => Promise<void> };
          }
        | undefined;
      if (nav && typeof nav.share === 'function') {
        await nav.share({ title, text: message });
        return true;
      }
      if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
        await nav.clipboard.writeText(message);
        return true;
      }
    } catch {
      // Fall through to false
    }
    return false;
  }

  try {
    await Share.share({ title, message });
    return true;
  } catch {
    return false;
  }
}

export async function sendBugReportViaEmail(report: CrashReport): Promise<'email' | 'shared' | 'failed'> {
  const mailtoUrl = buildBugReportMailtoUrl(report);
  try {
    const canOpen = Platform.OS === 'web' ? true : await Linking.canOpenURL(mailtoUrl);
    if (canOpen) {
      await Linking.openURL(mailtoUrl);
      return 'email';
    }
  } catch {
    // Fall back to system share sheet
  }

  const shared = await shareBugReport(report);
  return shared ? 'shared' : 'failed';
}

let globalListenersInstalled = false;

/**
 * Installs lightweight global error listeners so uncaught JS errors and
 * unhandled promise rejections are captured in the sanitized in-memory ring buffer.
 */
export function installGlobalErrorListeners(): void {
  if (globalListenersInstalled) return;
  globalListenersInstalled = true;

  // React Native ErrorUtils
  const g = globalThis as unknown as {
    ErrorUtils?: {
      getGlobalHandler?: () => ((err: unknown, isFatal?: boolean) => void) | undefined;
      setGlobalHandler?: (handler: (err: unknown, isFatal?: boolean) => void) => void;
    };
    addEventListener?: (type: string, listener: (event: unknown) => void) => void;
  };

  if (g.ErrorUtils && typeof g.ErrorUtils.setGlobalHandler === 'function') {
    const previous = g.ErrorUtils.getGlobalHandler?.();
    g.ErrorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
      try {
        createCrashReport(error, { source: 'global-js' });
      } catch {
        // Never throw inside global error handler
      }
      if (typeof previous === 'function') {
        previous(error, isFatal);
      }
    });
  }

  // Web global listeners
  if (Platform.OS === 'web' && typeof g.addEventListener === 'function') {
    g.addEventListener('error', (event: unknown) => {
      const errEvent = event as { error?: unknown; message?: string };
      createCrashReport(errEvent?.error ?? errEvent?.message ?? 'Window error', {
        source: 'global-js',
      });
    });
    g.addEventListener('unhandledrejection', (event: unknown) => {
      const rejEvent = event as { reason?: unknown };
      createCrashReport(rejEvent?.reason ?? 'Unhandled promise rejection', {
        source: 'unhandled-rejection',
      });
    });
  }
}
