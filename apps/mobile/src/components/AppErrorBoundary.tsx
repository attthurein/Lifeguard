import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Mail,
  RefreshCw,
  Share2,
  ShieldCheck,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  createCrashReport,
  formatCrashReportText,
  sendBugReportViaEmail,
  shareBugReport,
  type CrashReport,
} from '../services/errorReporter';
import { useTheme } from '../theme/ThemeProvider';

interface CrashFallbackProps {
  report: CrashReport;
  onReset: () => void;
}

function CrashFallbackScreen({ report, onReset }: CrashFallbackProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();
  const [showDetails, setShowDetails] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleEmailReport = async () => {
    const result = await sendBugReportViaEmail(report);
    if (result === 'email') {
      setStatusMessage(t('crashReport.emailOpened'));
    } else if (result === 'shared') {
      setStatusMessage(t('crashReport.sharedSuccess'));
    } else {
      setStatusMessage(t('crashReport.shareFailed'));
    }
  };

  const handleShareReport = async () => {
    const ok = await shareBugReport(report);
    setStatusMessage(ok ? t('crashReport.sharedSuccess') : t('crashReport.shareFailed'));
  };

  const reportText = formatCrashReportText(report);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.xl, gap: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroWrap}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: 'rgba(239, 68, 68, 0.14)',
                borderColor: colors.critical,
              },
            ]}
          >
            <AlertTriangle size={32} color={colors.critical} />
          </View>
          <Text
            style={[
              typography.heading2,
              { color: colors.textPrimary, textAlign: 'center', marginTop: spacing.md },
            ]}
          >
            {t('crashReport.title')}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs },
            ]}
          >
            {t('crashReport.subtitle')}
          </Text>
        </View>

        <View
          style={[
            styles.privacyCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <ShieldCheck size={20} color={colors.success} />
          <Text style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}>
            {t('crashReport.privacyReassurance')}
          </Text>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleEmailReport()}
            style={[
              styles.primaryBtn,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.button,
              },
            ]}
          >
            <Mail size={18} color="#FFFFFF" />
            <Text style={[typography.bodyLarge, { color: '#FFFFFF', fontWeight: '700' }]}>
              {t('crashReport.sendEmail')}
            </Text>
          </Pressable>

          <View style={styles.secondaryRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleShareReport()}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.button,
                },
              ]}
            >
              <Share2 size={16} color={colors.textPrimary} />
              <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                {t('crashReport.shareLog')}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={onReset}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.button,
                },
              ]}
            >
              <RefreshCw size={16} color={colors.primary} />
              <Text style={[typography.body, { color: colors.primary, fontWeight: '600' }]}>
                {t('crashReport.tryAgain')}
              </Text>
            </Pressable>
          </View>

          {statusMessage ? (
            <Text
              style={[
                typography.caption,
                { color: colors.success, textAlign: 'center', marginTop: spacing.xs },
              ]}
            >
              {statusMessage}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.detailsBox,
            {
              backgroundColor: colors.secondaryBackground,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowDetails((prev) => !prev)}
            style={[styles.detailsHeader, { padding: spacing.md }]}
          >
            <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
              {t('crashReport.viewDetails')} ({report.id})
            </Text>
            {showDetails ? (
              <ChevronUp size={18} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={18} color={colors.textSecondary} />
            )}
          </Pressable>

          {showDetails ? (
            <View
              style={[
                styles.codeWrap,
                {
                  borderTopColor: colors.border,
                  padding: spacing.md,
                },
              ]}
            >
              <Text
                selectable
                style={[
                  typography.caption,
                  {
                    color: colors.textMuted,
                    fontFamily: 'monospace',
                    lineHeight: 18,
                  },
                ]}
              >
                {reportText}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  report: CrashReport | null;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { report: null };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      report: createCrashReport(error, { source: 'react-boundary' }),
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const updated = createCrashReport(error, {
      source: 'react-boundary',
      componentStack: info.componentStack ?? undefined,
    });
    this.setState({ report: updated });
  }

  private handleReset = () => {
    this.setState({ report: null });
  };

  override render(): React.ReactNode {
    if (this.state.report) {
      return <CrashFallbackScreen report={this.state.report} onReset={this.handleReset} />;
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  heroWrap: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  primaryBtn: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  detailsBox: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeWrap: {
    borderTopWidth: 1,
  },
});
