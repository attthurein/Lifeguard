import type { LocalInsurancePolicy } from '../store/useFinancialStore';
import type { RecurringRuleItem } from '../utils/analytics';

export interface ScheduledReminderDescriptor {
  kind: 'daily_log' | 'policy_expiry' | 'recurring_due';
  title: string;
  body: string;
  triggerDate?: Date;
  dailyHour?: number;
  dailyMinute?: number;
}

export interface LocalNotificationsAdapter {
  requestPermissionsAsync(): Promise<boolean>;
  cancelAllScheduledAsync(): Promise<void>;
  scheduleReminderAsync(descriptor: ScheduledReminderDescriptor): Promise<string>;
}

function isWebOrNodeRuntime(): boolean {
  const g = globalThis as unknown as {
    document?: unknown;
    window?: unknown;
    navigator?: { product?: string };
  };
  if (g.document && g.window) return true;
  if (
    typeof process !== 'undefined' &&
    Boolean(process.versions?.node) &&
    g.navigator?.product !== 'ReactNative'
  ) {
    return true;
  }
  return false;
}

async function resolveNotificationsAdapter(
  override?: LocalNotificationsAdapter
): Promise<LocalNotificationsAdapter | null> {
  if (override) return override;
  if (isWebOrNodeRuntime()) return null;

  try {
    const Notifications = await import('expo-notifications');
    return {
      async requestPermissionsAsync() {
        const current = await Notifications.getPermissionsAsync();
        if (current.granted) return true;
        const requested = await Notifications.requestPermissionsAsync();
        return Boolean(requested.granted);
      },
      async cancelAllScheduledAsync() {
        await Notifications.cancelAllScheduledNotificationsAsync();
      },
      async scheduleReminderAsync(descriptor) {
        if (descriptor.kind === 'daily_log' && typeof descriptor.dailyHour === 'number') {
          return Notifications.scheduleNotificationAsync({
            content: {
              title: descriptor.title,
              body: descriptor.body,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DAILY,
              hour: descriptor.dailyHour,
              minute: descriptor.dailyMinute ?? 0,
            },
          });
        }
        if (descriptor.triggerDate) {
          return Notifications.scheduleNotificationAsync({
            content: {
              title: descriptor.title,
              body: descriptor.body,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: descriptor.triggerDate,
            },
          });
        }
        return '';
      },
    };
  } catch {
    return null;
  }
}

export interface SyncRemindersParams {
  dailyReminderEnabled: boolean;
  policyExpiryReminderEnabled: boolean;
  recurringReminderEnabled: boolean;
  reminderHour: number;
  reminderMinute?: number;
  policyLeadDays?: number;
  recurringLeadDays?: number;
  alertHour?: number;
  alertMinute?: number;
  policies: readonly LocalInsurancePolicy[];
  recurringRules: readonly RecurringRuleItem[];
  now?: Date;
  adapter?: LocalNotificationsAdapter;
}

export interface SyncRemindersResult {
  supported: boolean;
  permissionGranted: boolean;
  scheduledCount: number;
}

/**
 * Computes and schedules privacy-safe offline local reminders (never includes monetary amounts).
 */
export function buildReminderDescriptors(
  params: Omit<SyncRemindersParams, 'adapter'>
): ScheduledReminderDescriptor[] {
  const now = params.now ?? new Date();
  const out: ScheduledReminderDescriptor[] = [];

  const dailyHour = Math.max(0, Math.min(23, Math.trunc(params.reminderHour)));
  const dailyMinute = Math.max(0, Math.min(59, Math.trunc(params.reminderMinute ?? 0)));
  const policyLeadDays = Math.max(1, Math.min(90, Math.trunc(params.policyLeadDays ?? 14)));
  const recurringLeadDays = Math.max(0, Math.min(30, Math.trunc(params.recurringLeadDays ?? 0)));
  const alertHour = Math.max(0, Math.min(23, Math.trunc(params.alertHour ?? 9)));
  const alertMinute = Math.max(0, Math.min(59, Math.trunc(params.alertMinute ?? 0)));
  const alertTimeIso = `${String(alertHour).padStart(2, '0')}:${String(alertMinute).padStart(2, '0')}:00Z`;

  if (params.dailyReminderEnabled) {
    out.push({
      kind: 'daily_log',
      title: 'Lifeguard Finance',
      body: 'Take a moment to record today’s expenses and keep your cash flow up to date.',
      dailyHour,
      dailyMinute,
    });
  }

  if (params.policyExpiryReminderEnabled) {
    for (const policy of params.policies) {
      if (!policy.expiryDate) continue;
      const expiry = new Date(`${policy.expiryDate}T${alertTimeIso}`);
      if (Number.isNaN(expiry.getTime())) continue;
      const remindAt = new Date(expiry.getTime() - policyLeadDays * 24 * 60 * 60 * 1000);
      if (remindAt.getTime() > now.getTime()) {
        out.push({
          kind: 'policy_expiry',
          title: 'Insurance Policy Renewal Reminder',
          body: `${policy.policyName} (${policy.providerName}) expires on ${policy.expiryDate}.`,
          triggerDate: remindAt,
        });
      }
    }
  }

  if (params.recurringReminderEnabled) {
    for (const rule of params.recurringRules) {
      if (!rule.isActive || !rule.nextDueDate) continue;
      const dueAt = new Date(`${rule.nextDueDate}T${alertTimeIso}`);
      if (Number.isNaN(dueAt.getTime())) continue;
      const remindAt = new Date(dueAt.getTime() - recurringLeadDays * 24 * 60 * 60 * 1000);
      if (remindAt.getTime() > now.getTime()) {
        out.push({
          kind: 'recurring_due',
          title: 'Scheduled Transaction Due',
          body: `${rule.title} is scheduled for ${rule.nextDueDate}.`,
          triggerDate: remindAt,
        });
      }
    }
  }

  return out;
}

export async function syncLocalReminders(
  params: SyncRemindersParams
): Promise<SyncRemindersResult> {
  const adapter = await resolveNotificationsAdapter(params.adapter);
  if (!adapter) {
    return { supported: false, permissionGranted: false, scheduledCount: 0 };
  }

  const anyEnabled =
    params.dailyReminderEnabled ||
    params.policyExpiryReminderEnabled ||
    params.recurringReminderEnabled;

  await adapter.cancelAllScheduledAsync();
  if (!anyEnabled) {
    return { supported: true, permissionGranted: true, scheduledCount: 0 };
  }

  const granted = await adapter.requestPermissionsAsync();
  if (!granted) {
    return { supported: true, permissionGranted: false, scheduledCount: 0 };
  }

  const descriptors = buildReminderDescriptors(params);
  let scheduledCount = 0;
  for (const desc of descriptors) {
    const id = await adapter.scheduleReminderAsync(desc);
    if (id) scheduledCount += 1;
  }

  return {
    supported: true,
    permissionGranted: true,
    scheduledCount,
  };
}
