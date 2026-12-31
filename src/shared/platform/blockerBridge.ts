/**
 * Unified native bridge for Distraction Blocker across:
 * - Windows desktop (Tauri 2 Rust commands in windows_blocker.rs)
 * - Linux desktop (Tauri 2 Rust commands in linux_blocker.rs — X11 EWMH / truthful Wayland fallback)
 * - Android mobile (Capacitor 8 DistractionBlockerPlugin.java + BlockerMonitorService.java)
 * - Web browser (graceful, honest unsupported fallback — zero fake scanning or blocking)
 */
import { registerPlugin } from '@capacitor/core';
import { detectDesktopOs, isDesktopApp, registerDesktopEventListener } from './desktop';
import { isAndroidNative } from './android';
import {
  classifyAppCategory,
  type BlockerPermissionStatus,
  type BlockerPlatform,
  type IBlockerDiscoveredApp,
  type IBlockerPermissionEntry,
} from '@/modules/study-app/engine/blockerPolicy';

interface IAndroidBlockerPlugin {
  checkPermissions(): Promise<{
    usageAccess: BlockerPermissionStatus;
    overlay: BlockerPermissionStatus;
    notifications: BlockerPermissionStatus;
    installedApps: BlockerPermissionStatus;
    backgroundOperation: BlockerPermissionStatus;
  }>;
  requestUsageAccess(): Promise<{ opened: boolean }>;
  requestOverlayPermission(): Promise<{ opened: boolean }>;
  requestNotificationPermission(): Promise<{ opened: boolean }>;
  requestBatteryOptimization(): Promise<{ opened: boolean }>;
  openAppSettings(): Promise<{ opened: boolean }>;
  updateBlockerMonitor(options: { active: boolean; blockedPackages: string[] }): Promise<{ running: boolean }>;
  getMonitorStatus(): Promise<IAndroidMonitorStatus>;
  getPendingBlockedAttempt(): Promise<{ packageName: string | null; timestampMs?: number }>;
  addListener(
    eventName: 'blockerAttempt',
    listenerFunc: (event: { packageName?: string; timestampMs?: number }) => void,
  ): Promise<{ remove: () => Promise<void> }>;
  getInstalledApps(): Promise<{
    apps: Array<{ packageName: string; name: string; isSystemApp?: boolean; iconDataUrl?: string }>;
  }>;
  getUsageStats(options: { daysBack: number }): Promise<{
    complete: boolean;
    entries: IAndroidUsageStatEntry[];
  }>;
  getForegroundApp(): Promise<{
    packageName: string | null;
    timestampMs?: number;
    granted: boolean;
  }>;
  launchApp(options: { packageName: string }): Promise<{ ok: boolean }>;
}

const AndroidBlocker = registerPlugin<IAndroidBlockerPlugin>('DistractionBlocker');

export interface IBlockerForegroundAttemptEvent {
  processName?: string;
  exePath?: string;
  packageName?: string;
  windowTitle?: string;
  timestampMs: number;
}

export interface IBlockerUsageDeltaEvent {
  processName: string;
  exePath: string;
  dateKey: string;
  deltaMs: number;
}

export interface IAndroidUsageStatEntry {
  packageName: string;
  appName: string;
  foregroundMs: number;
  lastTimeUsedMs: number;
}

export interface IAndroidMonitorStatus {
  serviceRunning: boolean;
  freshHeartbeat: boolean;
  lastHeartbeatMs: number;
  monitorEnabled: boolean;
  usageGranted: boolean;
  overlayGranted: boolean;
  notificationsGranted: boolean;
  batteryUnrestricted: boolean;
  manufacturer: string;
  model: string;
  sdkInt: number;
}

export function getBlockerPlatform(): BlockerPlatform {
  if (isDesktopApp()) {
    return detectDesktopOs() === 'linux' ? 'linux' : 'windows';
  }
  if (isAndroidNative()) return 'android';
  return 'web';
}

export function isBlockerSupported(): boolean {
  return getBlockerPlatform() !== 'web';
}

async function invokeTauri<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isDesktopApp() || !window.__TAURI_INTERNALS__?.invoke) return null;
  try {
    return await window.__TAURI_INTERNALS__.invoke<T>(cmd, args);
  } catch (err) {
    console.warn(`[blockerBridge] ${cmd} failed:`, err);
    return null;
  }
}

export async function discoverInstalledApps(): Promise<IBlockerDiscoveredApp[]> {
  const platform = getBlockerPlatform();
  if (platform === 'windows') {
    const raw = await invokeTauri<Array<{ name: string; processName: string; exePath: string; iconDataUrl?: string }>>(
      'discover_windows_apps',
    );
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => {
      const cls = classifyAppCategory(item.name, item.processName);
      return {
        platform: 'windows',
        name: item.name,
        identifier: item.processName.toLowerCase(),
        processName: item.processName.toLowerCase(),
        exePath: item.exePath,
        category: cls.category,
        isRecommended: cls.isRecommended,
        iconDataUrl: item.iconDataUrl,
      };
    });
  }

  if (platform === 'linux') {
    const raw = await invokeTauri<Array<{ name: string; desktopId: string; processName: string; execPath: string }>>(
      'discover_linux_apps',
    );
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => {
      const cls = classifyAppCategory(item.name, item.processName);
      return {
        platform: 'linux',
        name: item.name,
        identifier: item.processName.toLowerCase(),
        processName: item.processName.toLowerCase(),
        exePath: item.execPath,
        category: cls.category,
        isRecommended: cls.isRecommended,
      };
    });
  }

  if (platform === 'android') {
    try {
      const res = await AndroidBlocker.getInstalledApps();
      return (res.apps ?? []).map((item) => {
        const cls = classifyAppCategory(item.name, item.packageName);
        return {
          platform: 'android',
          name: item.name,
          identifier: item.packageName.toLowerCase(),
          packageName: item.packageName,
          category: cls.category,
          isRecommended: cls.isRecommended,
          iconDataUrl: item.iconDataUrl,
        };
      });
    } catch {
      return [];
    }
  }

  return [];
}

export async function pickWindowsExecutable(): Promise<IBlockerDiscoveredApp | null> {
  if (getBlockerPlatform() !== 'windows') return null;
  const raw = await invokeTauri<{ name: string; processName: string; exePath: string; iconDataUrl?: string }>(
    'pick_windows_exe',
  );
  if (!raw) return null;
  const cls = classifyAppCategory(raw.name, raw.processName);
  return {
    platform: 'windows',
    name: raw.name,
    identifier: raw.processName.toLowerCase(),
    processName: raw.processName.toLowerCase(),
    exePath: raw.exePath,
    category: cls.category,
    isRecommended: cls.isRecommended,
    iconDataUrl: raw.iconDataUrl,
  };
}

export async function checkBlockerPermissions(): Promise<IBlockerPermissionEntry[]> {
  const platform = getBlockerPlatform();

  if (platform === 'windows') {
    const raw = await invokeTauri<{
      foregroundMonitoring: BlockerPermissionStatus;
      installedApps: BlockerPermissionStatus;
      notifications: BlockerPermissionStatus;
      autoStartup: BlockerPermissionStatus;
    }>('get_blocker_permissions_windows');

    return [
      {
        id: 'foreground_monitoring',
        title: 'Active window detection',
        description: 'Reads only the active foreground application process name.',
        whyNeeded: 'Needed to know when a selected app is opened and measure foreground usage accurately.',
        dataAccessed: 'Process name and executable path of the focused window only. No keystrokes, URLs, or screenshots.',
        howToRevoke: 'Disable Distraction Blocker or close Thermometer from the system tray.',
        optional: false,
        status: raw?.foregroundMonitoring ?? 'granted',
      },
      {
        id: 'installed_apps',
        title: 'Installed application list',
        description: 'Reads Start Menu shortcuts so you can pick applications to block.',
        whyNeeded: 'Lets you select installed apps without browsing your drive manually.',
        dataAccessed: 'Local Start Menu shortcut names and executable paths only.',
        howToRevoke: 'Not persisted outside Thermometer; clear data anytime in Settings.',
        optional: false,
        status: raw?.installedApps ?? 'granted',
      },
      {
        id: 'notifications',
        title: 'Notifications',
        description: 'Alerts when a scheduled profile activates or a focus lock ends.',
        whyNeeded: 'Keeps you informed without leaving apps silently locked.',
        dataAccessed: 'No personal data. Displays local toast reminders only.',
        howToRevoke: 'Windows Settings → System → Notifications → Thermometer.',
        optional: true,
        status: raw?.notifications ?? 'granted',
      },
      {
        id: 'auto_startup',
        title: 'Start with Windows',
        description: 'Optionally launches Thermometer in the background when you sign in.',
        whyNeeded: 'Allows scheduled blocking profiles to remain active after a reboot.',
        dataAccessed: 'Per-user HKCU Run registry entry only. No administrator rights required.',
        howToRevoke: 'Toggle off here or in Task Manager → Startup apps.',
        optional: true,
        status: raw?.autoStartup ?? 'not_requested',
      },
    ];
  }

  if (platform === 'linux') {
    const raw = await invokeTauri<{
      foregroundMonitoring: BlockerPermissionStatus;
      installedApps: BlockerPermissionStatus;
      notifications: BlockerPermissionStatus;
      autoStartup: BlockerPermissionStatus;
      sessionType: string;
      desktop: string;
      backend: string;
      note: string;
    }>('get_blocker_permissions_linux');

    return [
      {
        id: 'foreground_monitoring',
        title: `Active window detection (${raw?.sessionType ?? 'linux'})`,
        description: raw?.note ?? 'Uses X11 EWMH where available; Wayland restricts global window observation.',
        whyNeeded: 'Needed to detect when a selected application is opened during an active Focus session.',
        dataAccessed: 'Process name and executable path of the focused window only. No keystrokes, URLs, or screenshots.',
        howToRevoke: 'Disable Distraction Blocker or quit Thermometer from the system tray.',
        optional: false,
        status: raw?.foregroundMonitoring ?? 'not_supported',
      },
      {
        id: 'installed_apps',
        title: 'Desktop application entries',
        description: 'Reads standard XDG .desktop launchers (including Flatpak and Snap exports).',
        whyNeeded: 'Lets you pick installed applications without scanning your disk.',
        dataAccessed: 'Local .desktop names and executable paths only.',
        howToRevoke: 'Clear Thermometer data anytime in Settings.',
        optional: false,
        status: raw?.installedApps ?? 'granted',
      },
      {
        id: 'notifications',
        title: 'Desktop notifications',
        description: 'Uses libnotify (notify-send) while Thermometer is running (including in the tray).',
        whyNeeded: 'Alerts you when reminders fire or focus sessions complete.',
        dataAccessed: 'No personal data leaves your device.',
        howToRevoke: 'Configure notification rules in your desktop environment settings.',
        optional: true,
        status: raw?.notifications ?? 'not_supported',
      },
      {
        id: 'auto_startup',
        title: 'Start at login',
        description: 'Optional user-level XDG Autostart entry (~/.config/autostart/). No root required.',
        whyNeeded: 'Lets Thermometer start automatically when you sign in to your desktop session.',
        dataAccessed: 'One user-owned .desktop file under XDG_CONFIG_HOME/autostart/.',
        howToRevoke: 'Toggle off here or remove the entry from your desktop startup settings.',
        optional: true,
        status: raw?.autoStartup ?? 'not_requested',
      },
    ];
  }

  if (platform === 'android') {
    let raw: Awaited<ReturnType<IAndroidBlockerPlugin['checkPermissions']>> | null = null;
    try {
      raw = await AndroidBlocker.checkPermissions();
    } catch {
      raw = null;
    }

    return [
      {
        id: 'usage_access',
        title: 'Usage access',
        description: 'Allows Thermometer to check which selected app is currently in the foreground.',
        whyNeeded: 'Required for foreground app detection and real screen-time analytics.',
        dataAccessed: 'Daily foreground durations and app-switch events stored strictly on device.',
        howToRevoke: 'Android Settings → Apps → Special app access → Usage access → Thermometer.',
        optional: false,
        status: raw?.usageAccess ?? 'required',
      },
      {
        id: 'overlay',
        title: 'Display over other apps',
        description: 'Allows showing the Thermometer blocking screen above a blocked app.',
        whyNeeded: 'Required to interrupt a blocked launch attempt with the waiting countdown.',
        dataAccessed: 'No screen content is read or recorded.',
        howToRevoke: 'Android Settings → Apps → Special app access → Display over other apps.',
        optional: false,
        status: raw?.overlay ?? 'required',
      },
      {
        id: 'notifications',
        title: 'Notifications',
        description: 'Shows reminders when blocking schedules start or end.',
        whyNeeded: 'Keeps active protection visible and predictable.',
        dataAccessed: 'No personal data.',
        howToRevoke: 'Android Settings → Apps → Thermometer → Notifications.',
        optional: true,
        status: raw?.notifications ?? 'required',
      },
      {
        id: 'installed_apps',
        title: 'Launchable app visibility',
        description: 'Uses standard Android launcher queries (no broad all-packages access).',
        whyNeeded: 'Lets you pick distraction apps from your device.',
        dataAccessed: 'App names and package identifiers stay on your phone.',
        howToRevoke: 'Clear Thermometer app data anytime.',
        optional: false,
        status: raw?.installedApps ?? 'granted',
      },
      {
        id: 'background_operation',
        title: 'Background reliability',
        description: 'Manufacturer battery restrictions may pause monitoring when the app is closed.',
        whyNeeded: 'Optional setting to help Android keep scheduled protection active.',
        dataAccessed: 'No extra data.',
        howToRevoke: 'Android Settings → Apps → Thermometer → Battery.',
        optional: true,
        status: raw?.backgroundOperation ?? 'not_requested',
      },
    ];
  }

  return [];
}

export async function requestBlockerPermission(id: IBlockerPermissionEntry['id']): Promise<boolean> {
  const platform = getBlockerPlatform();
  if (platform === 'windows') {
    if (id === 'auto_startup') {
      const ok = await invokeTauri<boolean>('set_blocker_startup_enabled', { enabled: true });
      return Boolean(ok);
    }
    if (id === 'notifications') {
      const ok = await invokeTauri<boolean>('open_windows_settings', { target: 'notifications' });
      return Boolean(ok);
    }
    return false;
  }
  if (platform === 'linux') {
    if (id === 'auto_startup') {
      const ok = await invokeTauri<boolean>('set_blocker_startup_enabled', { enabled: true });
      return Boolean(ok);
    }
    return false;
  }
  if (platform === 'android') {
    try {
      if (id === 'usage_access') {
        await AndroidBlocker.requestUsageAccess();
        return true;
      }
      if (id === 'overlay') {
        await AndroidBlocker.requestOverlayPermission();
        return true;
      }
      if (id === 'notifications') {
        await AndroidBlocker.requestNotificationPermission();
        return true;
      }
      if (id === 'background_operation') {
        await AndroidBlocker.requestBatteryOptimization();
        return true;
      }
      await AndroidBlocker.openAppSettings();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function disableWindowsAutoStartup(): Promise<boolean> {
  const platform = getBlockerPlatform();
  if (platform !== 'windows' && platform !== 'linux') return false;
  const ok = await invokeTauri<boolean>('set_blocker_startup_enabled', { enabled: false });
  return Boolean(ok);
}

export async function syncNativeBlockerMonitor(params: {
  active: boolean;
  blockedProcesses: string[];
  blockedPackages?: string[];
}): Promise<void> {
  const platform = getBlockerPlatform();
  if (platform === 'windows' || platform === 'linux') {
    await invokeTauri('update_blocker_monitor', {
      config: { active: params.active, blockedProcesses: params.blockedProcesses },
    });
    return;
  }
  if (platform === 'android') {
    try {
      await AndroidBlocker.updateBlockerMonitor({
        active: params.active,
        blockedPackages: params.blockedPackages ?? [],
      });
    } catch {
      // Non-fatal if plugin unavailable.
    }
  }
}

export async function fetchAndroidMonitorStatus(): Promise<IAndroidMonitorStatus | null> {
  if (getBlockerPlatform() !== 'android') return null;
  try {
    return await AndroidBlocker.getMonitorStatus();
  } catch {
    return null;
  }
}

export async function consumePendingAndroidBlockedAttempt(): Promise<IBlockerForegroundAttemptEvent | null> {
  if (getBlockerPlatform() !== 'android') return null;
  try {
    const res = await AndroidBlocker.getPendingBlockedAttempt();
    if (!res.packageName) return null;
    return {
      packageName: res.packageName,
      timestampMs: res.timestampMs ?? Date.now(),
    };
  } catch {
    return null;
  }
}

export async function launchBlockedTargetApp(params: {
  exePath?: string;
  packageName?: string;
}): Promise<{ ok: boolean; message?: string }> {
  const platform = getBlockerPlatform();
  if (platform === 'windows' && params.exePath) {
    try {
      if (!window.__TAURI_INTERNALS__?.invoke) return { ok: false, message: 'Desktop runtime unavailable.' };
      await window.__TAURI_INTERNALS__.invoke('launch_windows_app', { exePath: params.exePath });
      return { ok: true };
    } catch (err) {
      return { ok: false, message: String(err) };
    }
  }
  if (platform === 'linux' && params.exePath) {
    try {
      if (!window.__TAURI_INTERNALS__?.invoke) return { ok: false, message: 'Desktop runtime unavailable.' };
      await window.__TAURI_INTERNALS__.invoke('launch_linux_app', { exePath: params.exePath });
      return { ok: true };
    } catch (err) {
      return { ok: false, message: String(err) };
    }
  }
  if (platform === 'android' && params.packageName) {
    try {
      await AndroidBlocker.launchApp({ packageName: params.packageName });
      return { ok: true };
    } catch (err) {
      return { ok: false, message: String(err) };
    }
  }
  return { ok: false, message: 'App launching is only available on Windows, Linux, and Android.' };
}

export async function fetchAndroidUsageStats(daysBack = 7): Promise<{
  complete: boolean;
  entries: IAndroidUsageStatEntry[];
}> {
  if (getBlockerPlatform() !== 'android') return { complete: false, entries: [] };
  try {
    return await AndroidBlocker.getUsageStats({ daysBack });
  } catch {
    return { complete: false, entries: [] };
  }
}

export async function registerBlockerAttemptListener(
  onAttempt: (payload: IBlockerForegroundAttemptEvent) => void,
): Promise<(() => void) | null> {
  const platform = getBlockerPlatform();
  if (platform === 'windows' || platform === 'linux') {
    return registerDesktopEventListener('thermometer://blocker-attempt', (data) => {
      if (data && typeof data === 'object') {
        onAttempt(data as IBlockerForegroundAttemptEvent);
      }
    });
  }
  if (platform === 'android') {
    try {
      const handle = await AndroidBlocker.addListener('blockerAttempt', (event) => {
        if (event?.packageName) {
          onAttempt({
            packageName: event.packageName,
            timestampMs: event.timestampMs ?? Date.now(),
          });
        }
      });
      return () => {
        void handle.remove();
      };
    } catch {
      return null;
    }
  }
  return null;
}

export async function registerBlockerUsageListener(
  onUsageDelta: (payload: IBlockerUsageDeltaEvent) => void,
): Promise<(() => void) | null> {
  const platform = getBlockerPlatform();
  if (platform !== 'windows' && platform !== 'linux') return null;
  return registerDesktopEventListener('thermometer://blocker-usage-delta', (data) => {
    if (data && typeof data === 'object') {
      onUsageDelta(data as IBlockerUsageDeltaEvent);
    }
  });
}
