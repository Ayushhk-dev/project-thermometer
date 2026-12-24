import { useCallback, useEffect, useRef, useState } from 'react';
import type { IScheduleTask } from '../types/domain';
import { toLocalDateKey } from '../engine/streaks';

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function fireBrowserNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return false;
  }
  if (window.Notification.permission !== 'granted') return false;
  try {
    new window.Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}

export interface IActiveReminder {
  id: string;
  taskId: string;
  title: string;
  subject: string;
  time: string;
}

export function useReminders(params: {
  tasks: readonly IScheduleTask[];
  notificationsEnabled: boolean;
  ready: boolean;
}) {
  const { tasks, notificationsEnabled, ready } = params;
  const firedRef = useRef<Set<string>>(new Set());
  const [activeReminder, setActiveReminder] = useState<IActiveReminder | null>(null);
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission(),
  );

  const dismissReminder = useCallback(() => {
    setActiveReminder(null);
  }, []);

  const refreshPermission = useCallback(() => {
    setPermission(getNotificationPermission());
  }, []);

  useEffect(() => {
    const syncPermission = () => {
      setPermission(getNotificationPermission());
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncPermission();
      }
    };
    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    const checkReminders = () => {
      const now = Date.now();
      const todayKey = toLocalDateKey(now);
      let nextBanner: IActiveReminder | null = null;

      for (const task of tasks) {
        if (task.completed || !task.reminderEnabled || task.date !== todayKey) continue;
        const [hh, mm] = task.time.split(':').map(Number);
        const taskDate = new Date();
        taskDate.setHours(hh ?? 0, mm ?? 0, 0, 0);
        const triggerMs = taskDate.getTime() - task.reminderMinutesBefore * 60_000;
        const fireKey = `${task.id}-${task.date}-${task.time}-${task.reminderMinutesBefore}`;

        // Active window runs from lead time (reminderMinutesBefore) until 1 minute after start time
        if (now >= triggerMs && now <= taskDate.getTime() + 60_000 && !firedRef.current.has(fireKey)) {
          firedRef.current.add(fireKey);
          if (!nextBanner) {
            nextBanner = {
              id: fireKey,
              taskId: task.id,
              title: task.title,
              subject: task.subject,
              time: task.time,
            };
          }
          if (notificationsEnabled) {
            fireBrowserNotification(
              `Upcoming: ${task.title}`,
              `${task.subject ? `${task.subject} · ` : ''}Scheduled at ${task.time}`,
            );
          }
        }
      }

      if (nextBanner) {
        setActiveReminder(nextBanner);
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 15_000);
    return () => window.clearInterval(id);
  }, [tasks, notificationsEnabled, ready]);

  return {
    activeReminder,
    dismissReminder,
    permission,
    refreshPermission,
  };
}
