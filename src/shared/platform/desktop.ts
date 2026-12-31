/**
 * Shared platform bridge for running the same Thermometer React frontend
 * inside a standard web browser OR inside the Tauri 2 Windows desktop shell.
 *
 * When running on the web, every native method gracefully reports
 * unsupported / no-op without throwing or requiring Tauri packages.
 */

export interface ITaskNotificationPayload {
  taskId: string;
  title: string;
  subject: string;
  date: string;
  time: string;
  triggerIso: string;
}

export interface INativeResult {
  ok: boolean;
  supported: boolean;
  message?: string;
}

export interface ITauriInternals {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  transformCallback?: (callback: (payload: unknown) => void, once?: boolean) => number;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: ITauriInternals;
  }
}

export type DesktopOs = 'windows' | 'linux' | 'macos' | 'web';

export function isDesktopApp(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof window.__TAURI_INTERNALS__?.invoke === 'function';
}

export function detectDesktopOs(): DesktopOs {
  if (!isDesktopApp()) return 'web';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('mac')) return 'macos';
  if (ua.includes('linux') || ua.includes('x11') || ua.includes('wayland')) return 'linux';
  return 'windows';
}

export function isLinuxDesktop(): boolean {
  return detectDesktopOs() === 'linux';
}

/**
 * True when compiled specifically for a packaged native app bundle
 * (`vite build --mode desktop` or `vite build --mode android`) OR when running
 * live inside Tauri / Capacitor Android.
 */
export function isDesktopEntryMode(): boolean {
  return (
    import.meta.env.VITE_APP_TARGET === 'desktop' ||
    import.meta.env.VITE_APP_TARGET === 'android' ||
    isDesktopApp()
  );
}

async function invokeNative<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isDesktopApp() || !window.__TAURI_INTERNALS__?.invoke) return null;
  try {
    return await window.__TAURI_INTERNALS__.invoke<T>(cmd, args);
  } catch (err) {
    console.warn(`[desktopBridge] command "${cmd}" failed:`, err);
    return null;
  }
}

export async function registerDesktopEventListener(
  eventName: string,
  handler: (payload: unknown) => void,
): Promise<(() => void) | null> {
  if (!isDesktopApp() || !window.__TAURI_INTERNALS__?.invoke) return null;
  const internals = window.__TAURI_INTERNALS__;
  if (typeof internals.transformCallback !== 'function') return null;

  try {
    const callbackId = internals.transformCallback((event) => {
      const data =
        event && typeof event === 'object' && 'payload' in event
          ? (event as { payload: unknown }).payload
          : event;
      handler(data);
    });
    const eventId = await invokeNative<number>('plugin:event|listen', {
      event: eventName,
      target: { kind: 'Any' },
      handler: callbackId,
    });
    if (typeof eventId !== 'number') return null;
    return () => {
      void invokeNative('plugin:event|unlisten', { event: eventName, eventId });
    };
  } catch {
    return null;
  }
}

export const desktopBridge = {
  isDesktopApp,
  isDesktopEntryMode,

  async scheduleNotification(payload: ITaskNotificationPayload): Promise<INativeResult> {
    if (!isDesktopApp()) return { ok: false, supported: false };
    const res = await invokeNative<INativeResult>('schedule_task_notification', { payload });
    return res ?? { ok: false, supported: true, message: 'Native scheduler did not respond.' };
  },

  async cancelNotification(taskId: string): Promise<INativeResult> {
    if (!isDesktopApp()) return { ok: false, supported: false };
    const res = await invokeNative<INativeResult>('cancel_task_notification', { taskId });
    return res ?? { ok: false, supported: true, message: 'Could not cancel notification.' };
  },

  async syncAllNotifications(payloads: ITaskNotificationPayload[]): Promise<INativeResult> {
    if (!isDesktopApp()) return { ok: false, supported: false };
    const res = await invokeNative<INativeResult>('sync_task_notifications', { payloads });
    return res ?? { ok: false, supported: true, message: 'Could not sync reminders.' };
  },

  async setTrayPreferences(params: {
    minimizeToTrayOnFocus: boolean;
    focusActive: boolean;
  }): Promise<void> {
    if (!isDesktopApp()) return;
    await invokeNative('set_tray_preferences', params);
  },

  async hideToTray(): Promise<void> {
    if (!isDesktopApp()) return;
    await invokeNative('hide_to_tray');
  },

  async quitApp(): Promise<void> {
    if (!isDesktopApp()) return;
    await invokeNative('quit_app');
  },
};
