import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-constants', () => ({
  default: {
    expoConfig: {
      version: '0.1.0',
      android: { versionCode: 1 },
      ios: { buildNumber: '1' },
      extra: { bugReportEmail: 'dev@lifeguardfinance.app' },
    },
  },
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 34 },
  Linking: {
    canOpenURL: vi.fn().mockResolvedValue(true),
    openURL: vi.fn().mockResolvedValue(undefined),
  },
  Share: {
    share: vi.fn().mockResolvedValue({ action: 'sharedAction' }),
  },
}));

import {
  buildBugReportMailtoUrl,
  createCrashReport,
  formatCrashReportText,
  getBugReportEmail,
  getRecentCrashReports,
  sanitizeErrorText,
} from './errorReporter';

describe('errorReporter — Privacy-safe Crash & Bug Reporting', () => {
  it('redacts emails, long numbers/balances, bearer tokens, JWTs, and user paths', () => {
    const dirty =
      'Failed for user alice@example.com balance 6500000 at C:\\Users\\Thurein\\app.ts with Bearer secret_token_123 and /Users/thurein/file.ts';
    const clean = sanitizeErrorText(dirty);

    expect(clean).not.toContain('alice@example.com');
    expect(clean).not.toContain('6500000');
    expect(clean).not.toContain('secret_token_123');
    expect(clean).not.toContain('Thurein');
    expect(clean).not.toContain('thurein');
    expect(clean).toContain('[REDACTED_EMAIL]');
    expect(clean).toContain('[REDACTED_NUM]');
    expect(clean).toContain('Bearer [REDACTED_TOKEN]');
    expect(clean).toContain('C:\\Users\\[USER]\\app.ts');
    expect(clean).toContain('/Users/[USER]/file.ts');
  });

  it('truncates excessively long stack traces cleanly', () => {
    const huge = 'A'.repeat(2000);
    const clean = sanitizeErrorText(huge, 120);
    expect(clean.length).toBeLessThan(145);
    expect(clean).toContain('[truncated]');
  });

  it('builds a structured privacy-safe crash report and mailto URL', () => {
    const err = new TypeError('Cannot read balance 9876543 for bob@test.com');
    const report = createCrashReport(err, {
      source: 'react-boundary',
      componentStack: 'at HomeScreen\n  at RootNavigator',
    });

    expect(report.id).toMatch(/^LG-\d{8}-[A-Z0-9]{4}$/);
    expect(report.appVersion).toBe('0.1.0');
    expect(report.platform).toBe('android');
    expect(report.errorName).toBe('TypeError');
    expect(report.errorMessage).not.toContain('9876543');
    expect(report.errorMessage).not.toContain('bob@test.com');
    expect(getRecentCrashReports()[0]?.id).toBe(report.id);

    const text = formatCrashReportText(report);
    expect(text).toContain('Lifeguard Finance — Crash / Bug Report');
    expect(text).toContain('Privacy Note:');
    expect(text).toContain('HomeScreen');

    expect(getBugReportEmail()).toBe('dev@lifeguardfinance.app');
    const mailto = buildBugReportMailtoUrl(report);
    expect(mailto.startsWith('mailto:dev%40lifeguardfinance.app?subject=')).toBe(true);
    expect(mailto).toContain(encodeURIComponent(report.id));
  });
});
