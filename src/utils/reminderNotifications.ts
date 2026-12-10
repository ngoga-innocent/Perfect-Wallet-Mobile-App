import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { FinancialReminder } from "@/api/financialReminderApi";

/**
 * Device-local reminder notifications.
 *
 * These are a backup for the server push notifications: they fire even when
 * the backend cron has not run or the device is offline, as long as the app
 * has been opened recently enough to (re)schedule them.
 *
 * On every sync we cancel the notifications we scheduled earlier and rebuild
 * the plan from the current reminders, so edits and completions are always
 * reflected.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const NOTIFICATION_HOUR = 9;

/** iOS keeps at most 64 pending local notifications per app. */
const MAX_SCHEDULED = 60;

/** Keep a small horizon per reminder so a long window cannot flood the queue. */
const MAX_DAYS_PER_REMINDER = 4;

/**
 * Mirror the backend's default overdue lookback so the device backup does not
 * keep nagging forever about very old debts.
 */
const MAX_OVERDUE_DAYS = 365;

const LOCAL_FLAG = "financial_reminder_local";

export type ReminderNotificationKind = "upcoming" | "overdue";

export type ReminderNotificationPlanItem = {
  reminder: FinancialReminder;
  /** Local date-time at which the notification should fire. */
  date: Date;
  kind: ReminderNotificationKind;
};

function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;

  return new Date(Number(year), Number(month) - 1, Number(day));
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
  );
}

function atHour(date: Date, hour: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    hour,
    0,
    0,
    0,
  );
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/**
 * Overdue cadence offsets, mirroring the backend: 1, 3, 7 then weekly.
 */
function overdueOffsets(maxDays: number): number[] {
  const offsets = [1, 3, 7];

  for (let day = 14; day <= maxDays; day += 7) {
    offsets.push(day);
  }

  return offsets;
}

function planForReminder(
  reminder: FinancialReminder,
  now: Date,
): ReminderNotificationPlanItem[] {
  if (reminder.status !== "pending") {
    return [];
  }

  const due = parseDateOnly(reminder.payment_date);

  if (!due) {
    return [];
  }

  const dueDay = startOfDay(due);
  const today = startOfDay(now);
  const items: ReminderNotificationPlanItem[] = [];

  if (dueDay >= today) {
    // Upcoming: the start of the reminder window, the day before and the
    // due date itself. Deduplicated and clamped to the future.
    const windowStart = addDays(
      dueDay,
      -(reminder.remind_days_before ?? 0),
    );

    const candidates = [windowStart, addDays(dueDay, -1), dueDay];

    const seen = new Set<string>();

    candidates.forEach((candidate) => {
      if (candidate < today) {
        return;
      }

      const key = dateKey(candidate);

      if (seen.has(key)) {
        return;
      }

      seen.add(key);

      items.push({
        reminder,
        date: atHour(candidate, NOTIFICATION_HOUR),
        kind: "upcoming",
      });
    });

    return items;
  }

  // Overdue: next few cadence days from the daily offset count.
  const daysOverdue = Math.round(
    (today.getTime() - dueDay.getTime()) / MS_PER_DAY,
  );

  if (daysOverdue > MAX_OVERDUE_DAYS) {
    return items;
  }

  overdueOffsets(daysOverdue + 60)
    .filter((offset) => offset >= daysOverdue)
    .slice(0, MAX_DAYS_PER_REMINDER)
    .forEach((offset) => {
      items.push({
        reminder,
        date: atHour(addDays(dueDay, offset), NOTIFICATION_HOUR),
        kind: "overdue",
      });
    });

  return items;
}

/**
 * Build the sorted, capped list of notifications to schedule.
 * Exported for tests and previews.
 */
export function buildReminderNotificationPlan(
  reminders: FinancialReminder[],
  now: Date = new Date(),
): ReminderNotificationPlanItem[] {
  const future: ReminderNotificationPlanItem[] = [];

  reminders.forEach((reminder) => {
    planForReminder(reminder, now).forEach((item) => {
      if (item.date > now) {
        future.push(item);
      }
    });
  });

  future.sort((a, b) => a.date.getTime() - b.date.getTime());

  return future.slice(0, MAX_SCHEDULED);
}

function buildBody(item: ReminderNotificationPlanItem): string {
  const due = parseDateOnly(item.reminder.payment_date);

  if (!due) {
    return item.reminder.name;
  }

  const amount = `${Number(item.reminder.amount).toLocaleString("en-US")} RWF`;

  if (item.kind === "overdue") {
    const days = Math.max(
      1,
      Math.round(
        (startOfDay(item.date).getTime() - startOfDay(due).getTime()) /
          MS_PER_DAY,
      ),
    );

    return `${item.reminder.name} of ${amount} is overdue by ${days} ${
      days === 1 ? "day" : "days"
    }.`;
  }

  const daysUntil = Math.round(
    (startOfDay(due).getTime() - startOfDay(item.date).getTime()) /
      MS_PER_DAY,
  );

  if (daysUntil <= 0) {
    return `${item.reminder.name} of ${amount} is due today.`;
  }

  if (daysUntil === 1) {
    return `${item.reminder.name} of ${amount} is due tomorrow.`;
  }

  return `${item.reminder.name} of ${amount} is due in ${daysUntil} days.`;
}

async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  const settings = await Notifications.getPermissionsAsync();

  if (settings.granted) {
    return true;
  }

  if (!settings.canAskAgain) {
    return false;
  }

  const next = await Notifications.requestPermissionsAsync();

  return next.granted;
}

async function cancelOwnNotifications(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  const ours = scheduled.filter(
    (request) =>
      request.content.data?.[LOCAL_FLAG] === true &&
      request.content.data?.type === "financial_reminder",
  );

  await Promise.all(
    ours.map((request) =>
      Notifications.cancelScheduledNotificationAsync(request.identifier),
    ),
  );
}

/**
 * Replace all locally scheduled reminder notifications with a fresh plan.
 * Safe to call often; it is a no-op on web or when permission is denied.
 */
let scheduleToken = 0;

export async function scheduleReminderLocalNotifications(
  reminders: FinancialReminder[],
): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  const token = ++scheduleToken;

  try {
    const allowed = await ensureNotificationPermission();

    // A newer call has started while we were waiting; let it win.
    if (token !== scheduleToken) {
      return;
    }

    await cancelOwnNotifications();

    if (token !== scheduleToken) {
      return;
    }

    if (!allowed) {
      return;
    }

    const plan = buildReminderNotificationPlan(reminders);

    for (const item of plan) {
      if (token !== scheduleToken) {
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title:
            item.kind === "overdue"
              ? "Overdue Payment Reminder"
              : "P Cash Flow Reminder",
          body: buildBody(item),
          sound: "default",
          data: {
            type: "financial_reminder",
            local: true,
            [LOCAL_FLAG]: true,
            reminder_id: item.reminder.id,
            url: `/(tabs)/more/financial-calendar?reminderId=${item.reminder.id}`,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.date,
          channelId: "default",
        },
      });
    }
  } catch (error) {
    console.log("Unable to schedule local reminder notifications:", error);
  }
}

export async function cancelReminderLocalNotifications(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  // Invalidate any in-flight schedule so it does not re-add notifications.
  scheduleToken += 1;

  try {
    await cancelOwnNotifications();
  } catch (error) {
    console.log("Unable to cancel local reminder notifications:", error);
  }
}
