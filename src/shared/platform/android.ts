/**
 * Capacitor 8 Android native bridge for Thermometer.
 *
 * Keeps all Android-specific plugin calls isolated here so the shared React
 * dashboard continues to run cleanly in standard browsers and Tauri 2 desktop.
 */
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  LocalNotifications,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ITaskNotificationPayload, INativeResult } from './desktop';

export const ANDROID_SCHEDULE_CHANNEL_ID = 'thermometer_schedule';
const NOTIFICATION_IDS_STORAGE_KEY = 'thermometer_android_notif_ids_v1';

export type ExactAlarmStatus = 'granted' | 'denied' | 'unsupported';

export function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isAndroidEntryMode(): boolean {
  return import.meta.env.VITE_APP_TARGET === 'android' || isAndroidNative();
}

/**
 * Deterministic positive 31-bit integer ID from a task string ID so repeated
 * syncs replace the exact same Android alarm instead of duplicating it.
 */
export function stableNotificationId(taskId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < taskId.length; i += 1) {
    hash ^= taskId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = Math.abs(hash) % 2147483000;
  return positive === 0 ? 1 : positive;
}

function readTrackedNotificationIds(): number[] {
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === 'number' && Number.isInteger(id));
  } catch {
    return [];
  }
}

function writeTrackedNotificationIds(ids: number[]): void {
  try {
    window.localStorage.setItem(NOTIFICATION_IDS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

function buildReminderBody(payload: ITaskNotificationPayload): string {
  const title = payload.title.trim();
  const subject = payload.subject.trim();
  const label = title || subject;
  if (label) {
    return `Your ${label} session is scheduled to start now. Open Thermometer and begin your focus session.`;
  }
  return 'Your focus session is scheduled to start now. Open Thermometer and begin your focus session.';
}

export async function configureAndroidStatusBar(colorHex = '#04090A'): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: colorHex });
  } catch {
    // Non-fatal on older WebViews or emulators.
  }
}

export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await LocalNotifications.createChannel({
      id: ANDROID_SCHEDULE_CHANNEL_ID,
      name: 'Schedule Reminders',
      description: 'Scheduled focus session reminders from Thermometer.',
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  } catch (err) {
    console.warn('[androidBridge] failed to create notification channel:', err);
  }
}

export async function checkAndroidNotificationPermission(): Promise<
  'granted' | 'denied' | 'prompt'
> {
  if (!isAndroidNative()) return 'prompt';
  try {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') return 'granted';
    if (status.display === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export async function requestAndroidNotificationPermission(): Promise<
  'granted' | 'denied' | 'prompt'
> {
  if (!isAndroidNative()) return 'prompt';
  try {
    await ensureAndroidNotificationChannel();
    const status = await LocalNotifications.requestPermissions();
    if (status.display === 'granted') return 'granted';
    if (status.display === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'denied';
  }
}

export async function checkAndroidExactAlarmStatus(): Promise<ExactAlarmStatus> {
  if (!isAndroidNative()) return 'unsupported';
  try {
    const result = await LocalNotifications.checkExactNotificationSetting();
    if (result.exact_alarm === 'granted') return 'granted';
    return 'denied';
  } catch {
    return 'unsupported';
  }
}

export async function requestAndroidExactAlarmSetting(): Promise<ExactAlarmStatus> {
  if (!isAndroidNative()) return 'unsupported';
  try {
    const result = await LocalNotifications.changeExactNotificationSetting();
    return result.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

export async function syncAndroidScheduledNotifications(
  payloads: ITaskNotificationPayload[],
): Promise<INativeResult> {
  if (!isAndroidNative()) return { ok: false, supported: false };

  try {
    const permission = await checkAndroidNotificationPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        supported: true,
        message: 'Notification permission is not granted yet.',
      };
    }

    await ensureAndroidNotificationChannel();

    const previousIds = readTrackedNotificationIds();
    const pending = await LocalNotifications.getPending();
    const toCancelSet = new Set<number>(previousIds);
    for (const item of pending.notifications) {
      toCancelSet.add(item.id);
    }

    if (toCancelSet.size > 0) {
      await LocalNotifications.cancel({
        notifications: Array.from(toCancelSet).map((id) => ({ id })),
      });
    }

    const nowMs = Date.now();
    const notifications: LocalNotificationSchema[] = [];
    const nextIds: number[] = [];

    for (const payload of payloads) {
      const triggerMs = Date.parse(payload.triggerIso);
      if (!Number.isFinite(triggerMs) || triggerMs <= nowMs + 1_000) continue;

      const id = stableNotificationId(payload.taskId);
      nextIds.push(id);

      notifications.push({
        id,
        title: "Let's Begin This Session",
        body: buildReminderBody(payload),
        channelId: ANDROID_SCHEDULE_CHANNEL_ID,
        schedule: {
          at: new Date(triggerMs),
          allowWhileIdle: true,
        },
        extra: {
          taskId: payload.taskId,
          route: '/app/schedule',
        },
      });
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
    writeTrackedNotificationIds(nextIds);

    return { ok: true, supported: true };
  } catch (err) {
    console.warn('[androidBridge] failed to sync scheduled notifications:', err);
    return {
      ok: false,
      supported: true,
      message: 'Could not sync Android scheduled reminders.',
    };
  }
}

export async function registerAndroidNotificationTapListener(
  onTap: (taskId: string | null) => void,
): Promise<(() => void) | null> {
  if (!isAndroidNative()) return null;
  try {
    const handle = await LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (action) => {
        const extra = action.notification?.extra as { taskId?: unknown } | undefined;
        const taskId = typeof extra?.taskId === 'string' ? extra.taskId : null;
        onTap(taskId);
      },
    );
    return () => {
      void handle.remove();
    };
  } catch {
    return null;
  }
}

export async function registerAndroidLifecycleListeners(params: {
  onResume?: () => void;
  onBackButton?: () => boolean;
}): Promise<() => void> {
  if (!isAndroidNative()) return () => {};
  const cleanups: Array<() => void> = [];

  if (params.onResume) {
    try {
      const stateHandle = await CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) params.onResume?.();
      });
      cleanups.push(() => {
        void stateHandle.remove();
      });
    } catch {
      // Ignore if listener unavailable.
    }
  }

  if (params.onBackButton) {
    try {
      const backHandle = await CapApp.addListener('backButton', ({ canGoBack }) => {
        const handled = params.onBackButton?.() ?? false;
        if (handled) return;
        if (canGoBack) {
          window.history.back();
        } else {
          void CapApp.minimizeApp();
        }
      });
      cleanups.push(() => {
        void backHandle.remove();
      });
    } catch {
      // Ignore if listener unavailable.
    }
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
