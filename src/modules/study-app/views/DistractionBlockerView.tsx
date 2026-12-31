import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Download, Lock, Shield, Smartphone } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Switch } from '@astryxdesign/core/Switch';
import { useStudyStore } from '../hooks/useStudyStore';
import { getKv, setKv } from '../storage/db';
import { toLocalDateKey } from '../engine/streaks';
import {
  BLOCKER_KV_KEY,
  PROTECTION_STATUS_LABELS,
  computeOverrideUntilMs,
  createEmptyBlockerState,
  createStableId,
  deduplicateApps,
  deriveProtectionStatus,
  evaluateBlockDecision,
  sanitizeBlockerState,
  type IBlockerAppTarget,
  type IBlockerDiscoveredApp,
  type IBlockerPermissionEntry,
  type IBlockerState,
  type IBlockerWaitState,
} from '../engine/blockerPolicy';
import {
  checkBlockerPermissions,
  consumePendingAndroidBlockedAttempt,
  disableWindowsAutoStartup,
  discoverInstalledApps,
  fetchAndroidMonitorStatus,
  fetchAndroidUsageStats,
  getBlockerPlatform,
  launchBlockedTargetApp,
  pickWindowsExecutable,
  registerBlockerAttemptListener,
  registerBlockerUsageListener,
  requestBlockerPermission,
  syncNativeBlockerMonitor,
  type IAndroidMonitorStatus,
} from '@/shared/platform/blockerBridge';
import {
  hasSeenBlockerPermissionIntro,
  isTutorialPreviewActive,
  markBlockerPermissionIntroSeen,
} from '../onboarding/androidOnboarding';
import { SITE_CONFIG } from '@/shared/constants/site';
import { buttonClasses } from '@/shared/ui';
import { BlockerAppsSection } from '../components/blocker/BlockerAppsSection';
import { BlockerAnalyticsSection } from '../components/blocker/BlockerAnalyticsSection';
import { BlockerPermissionsSection } from '../components/blocker/BlockerPermissionsSection';
import { BlockerPermissionIntro } from '../components/blocker/BlockerPermissionIntro';
import { BlockedAttemptModal } from '../components/blocker/BlockedAttemptModal';

type BlockerTab = 'overview' | 'apps' | 'analytics' | 'permissions';

function buildDeviceBatteryHint(status: IAndroidMonitorStatus): string | null {
  if (status.batteryUnrestricted) return null;
  const mfg = status.manufacturer.toLowerCase();
  if (/xiaomi|redmi|poco/.test(mfg)) {
    return `${status.manufacturer} devices often pause background monitors unless Autostart is enabled and Battery saver is set to "No restrictions" for Thermometer.`;
  }
  if (/samsung/.test(mfg)) {
    return `On Samsung devices, add Thermometer to "Never sleeping apps" under Settings → Battery to keep monitoring reliable.`;
  }
  if (/oneplus|oppo|realme|vivo/.test(mfg)) {
    return `${status.manufacturer} devices may stop background monitoring unless background activity and auto-launch are allowed for Thermometer.`;
  }
  return 'Battery optimization may pause background monitoring when Thermometer is swiped away.';
}

export function DistractionBlockerView() {
  const { nowMs, focusTimer, sessions, settings, showToast } = useStudyStore();
  const platform = getBlockerPlatform();

  const [tab, setTab] = useState<BlockerTab>('overview');
  const [state, setState] = useState<IBlockerState>(() => createEmptyBlockerState());
  const [loaded, setLoaded] = useState(false);
  const [discoveredApps, setDiscoveredApps] = useState<IBlockerDiscoveredApp[]>([]);
  const [scanning, setScanning] = useState(false);
  const [permissions, setPermissions] = useState<IBlockerPermissionEntry[]>([]);
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [androidMonitor, setAndroidMonitor] = useState<IAndroidMonitorStatus | null>(null);
  const [showPermIntro, setShowPermIntro] = useState<boolean>(
    () => platform !== 'web' && !isTutorialPreviewActive() && !hasSeenBlockerPermissionIntro(),
  );

  // Blocked attempt overlay state
  const [attemptAppId, setAttemptAppId] = useState<string | null>(null);
  const [activeWait, setActiveWait] = useState<IBlockerWaitState | null>(null);

  const persistState = useCallback((updater: (prev: IBlockerState) => IBlockerState) => {
    setState((prev) => {
      const next = updater(prev);
      void setKv(BLOCKER_KV_KEY, next);
      return next;
    });
  }, []);

  // Load persisted blocker state from the existing IndexedDB database (preserves saved profiles internally).
  useEffect(() => {
    void getKv<IBlockerState>(BLOCKER_KV_KEY).then((raw) => {
      if (raw) setState(sanitizeBlockerState(raw));
      setLoaded(true);
    });
  }, []);

  const refreshPermissions = useCallback(async () => {
    if (platform === 'web') return;
    setLoadingPerms(true);
    try {
      const list = await checkBlockerPermissions();
      setPermissions(list);
      if (platform === 'android') {
        const mon = await fetchAndroidMonitorStatus();
        setAndroidMonitor(mon);
      }
    } finally {
      setLoadingPerms(false);
    }
  }, [platform]);

  const handleScanApps = useCallback(async () => {
    if (platform === 'web') return;
    setScanning(true);
    try {
      const list = await discoverInstalledApps();
      setDiscoveredApps(deduplicateApps(list));
      if (list.length === 0) {
        showToast('No additional launchable applications found.', 'neutral');
      }
    } finally {
      setScanning(false);
    }
  }, [platform, showToast]);

  // Recheck real OS permissions and native monitor state on mount and return from system settings.
  useEffect(() => {
    if (platform === 'web') return;
    void refreshPermissions();
    void handleScanApps();
    const onFocus = () => {
      void refreshPermissions();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshPermissions();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [handleScanApps, platform, refreshPermissions]);

  // Pull real Android usage stats when on Android and permission is granted.
  useEffect(() => {
    if (platform !== 'android' || !loaded) return;
    void fetchAndroidUsageStats(7).then((res) => {
      if (!res.entries.length) return;
      const dateKey = toLocalDateKey(Date.now());
      persistState((prev) => {
        const nextUsage = [...prev.usage];
        for (const item of res.entries) {
          const matchedApp = prev.selectedApps.find(
            (a) => a.identifier.toLowerCase() === item.packageName.toLowerCase(),
          );
          if (!matchedApp) continue;
          const idx = nextUsage.findIndex(
            (u) => u.appId === matchedApp.id && u.dateKey === dateKey,
          );
          const entry = {
            appId: matchedApp.id,
            appName: matchedApp.name,
            category: matchedApp.category,
            dateKey,
            foregroundMs: item.foregroundMs,
            complete: res.complete,
          };
          if (idx >= 0) nextUsage[idx] = entry;
          else nextUsage.push(entry);
        }
        return { ...prev, usage: nextUsage };
      });
    });
  }, [loaded, persistState, platform]);

  // Strict trigger source of truth: normal Thermometer focus session ONLY (never idle, never break).
  const focusSessionRunning = focusTimer.status === 'running' && focusTimer.kind === 'focus';
  const overrideActive =
    state.manualOverrideUntilMs !== null && state.manualOverrideUntilMs > nowMs;
  const focusLockActive = state.focusLockEnabled && focusSessionRunning;
  const protectionRequested =
    !overrideActive &&
    focusLockActive &&
    state.selectedApps.some((a) => a.enabled);

  // Immediately clear any stale blocking overlay if the focus session stops, pauses, or switches to break.
  useEffect(() => {
    if (!focusSessionRunning || overrideActive) {
      setAttemptAppId(null);
      setActiveWait(null);
    }
  }, [focusSessionRunning, overrideActive]);

  // Sync live monitor rules with native Windows / Android watchers.
  useEffect(() => {
    if (platform === 'web' || !loaded) return;
    const blockedProcesses = state.selectedApps
      .filter((a) => a.enabled && (a.platform === 'windows' || a.platform === 'linux'))
      .map((a) => (a.processName ?? a.identifier).toLowerCase());
    const blockedPackages = state.selectedApps
      .filter((a) => a.enabled && a.platform === 'android')
      .map((a) => (a.packageName ?? a.identifier).toLowerCase());
    const hasTargets = platform === 'android' ? blockedPackages.length > 0 : blockedProcesses.length > 0;
    void syncNativeBlockerMonitor({
      active: protectionRequested && hasTargets,
      blockedProcesses,
      blockedPackages,
    }).then(() => {
      if (platform === 'android') {
        void fetchAndroidMonitorStatus().then(setAndroidMonitor);
      }
    });
  }, [loaded, platform, protectionRequested, state.selectedApps]);

  // Listen to native Windows / Android foreground attempt & real usage delta events.
  useEffect(() => {
    if (platform === 'web' || !loaded) return;
    let disposeAttempt: (() => void) | null = null;
    let disposeUsage: (() => void) | null = null;

    const handleAttemptPayload = (payload: {
      processName?: string;
      packageName?: string;
      timestampMs?: number;
    }) => {
      if (!focusSessionRunning || overrideActive) return;
      const id =
        (platform === 'android' ? payload.packageName : payload.processName)?.toLowerCase() ?? '';
      if (!id) return;
      const target = state.selectedApps.find((a) => {
        if (!a.enabled) return false;
        const candidate = (
          platform === 'android' ? a.packageName ?? a.identifier : a.processName ?? a.identifier
        ).toLowerCase();
        return candidate === id;
      });
      if (!target) return;
      setAttemptAppId(target.id);
      persistState((prev) => ({
        ...prev,
        events: [
          ...prev.events,
          {
            id: createStableId('evt'),
            appId: target.id,
            appName: target.name,
            type: 'attempt',
            timestampMs: payload.timestampMs || Date.now(),
            profileId: null,
            focusSessionId: focusTimer.sessionStartedAtMs
              ? String(focusTimer.sessionStartedAtMs)
              : null,
            delayMinutes: prev.defaultDelayMinutes,
            overridden: false,
          },
        ],
      }));
    };

    if (platform === 'android') {
      void consumePendingAndroidBlockedAttempt().then((pending) => {
        if (pending) handleAttemptPayload(pending);
      });
    }

    void registerBlockerAttemptListener((payload) => {
      handleAttemptPayload(payload);
    }).then((fn) => {
      disposeAttempt = fn;
    });

    if (platform === 'windows' || platform === 'linux') {
      void registerBlockerUsageListener((delta) => {
        const proc = delta.processName.toLowerCase();
        const target = state.selectedApps.find(
          (a) => (a.processName ?? a.identifier).toLowerCase() === proc,
        );
        if (!target) return;
        persistState((prev) => {
          const nextUsage = [...prev.usage];
          const idx = nextUsage.findIndex(
            (u) => u.appId === target.id && u.dateKey === delta.dateKey,
          );
          if (idx >= 0) {
            nextUsage[idx] = {
              ...nextUsage[idx]!,
              foregroundMs: nextUsage[idx]!.foregroundMs + delta.deltaMs,
              complete: true,
            };
          } else {
            nextUsage.push({
              appId: target.id,
              appName: target.name,
              category: target.category,
              dateKey: delta.dateKey,
              foregroundMs: delta.deltaMs,
              complete: true,
            });
          }
          return { ...prev, usage: nextUsage };
        });
      }).then((fn) => {
        disposeUsage = fn;
      });
    }

    return () => {
      disposeAttempt?.();
      disposeUsage?.();
    };
  }, [focusSessionRunning, focusTimer.sessionStartedAtMs, loaded, overrideActive, persistState, platform, state.selectedApps]);

  const completedFocusSessions = useMemo(
    () => sessions.filter((s) => s.kind === 'focus' && s.status === 'completed').length,
    [sessions],
  );

  // WEB FALLBACK — Honest availability message with real configured download links.
  if (platform === 'web') {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 pt-20 pb-28 text-center">
        <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]">
          <Shield className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-[var(--ink-primary)] sm:text-3xl">
          Distraction Blocker
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--ink-secondary)]">
          Distraction Blocker is available only in the Thermometer application. Download the application to use this feature.
        </p>
        <p className="mt-2 max-w-md text-xs text-[var(--ink-muted)]">
          Blocking installed applications requires native Windows or Android capabilities that browsers do not provide.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {SITE_CONFIG.desktopApp.windowsInstallerUrl ? (
            <a
              href={SITE_CONFIG.desktopApp.windowsInstallerUrl}
              download={SITE_CONFIG.desktopApp.installerFileName}
              className={buttonClasses({ variant: 'primary', size: 'md' })}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download for Windows
            </a>
          ) : null}
          {SITE_CONFIG.androidApp.apkUrl ? (
            <a
              href={SITE_CONFIG.androidApp.apkUrl}
              download={SITE_CONFIG.androidApp.apkFileName}
              className={buttonClasses({ variant: 'secondary', size: 'md' })}
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              Get Android app
            </a>
          ) : (
            <Link
              to={SITE_CONFIG.routes.download}
              className={buttonClasses({ variant: 'secondary', size: 'md' })}
            >
              View downloads
            </Link>
          )}
        </div>
      </div>
    );
  }

  const usageGranted =
    platform === 'windows' ||
    platform === 'linux' ||
    Boolean(androidMonitor?.usageGranted ?? permissions.find((p) => p.id === 'usage_access')?.status === 'granted');
  const overlayGranted =
    platform === 'windows' ||
    platform === 'linux' ||
    Boolean(androidMonitor?.overlayGranted ?? permissions.find((p) => p.id === 'overlay')?.status === 'granted');
  const linuxMonitorSupported =
    platform !== 'linux' ||
    permissions.find((p) => p.id === 'foreground_monitoring')?.status === 'granted';
  const monitorRunning =
    platform === 'windows'
      ? protectionRequested
      : platform === 'linux'
        ? protectionRequested && linuxMonitorSupported
        : Boolean(androidMonitor?.serviceRunning && androidMonitor.freshHeartbeat);
  const monitorInterrupted =
    platform === 'android' &&
    Boolean(androidMonitor?.monitorEnabled && !androidMonitor.serviceRunning);

  const runtimeStatus = deriveProtectionStatus({
    platform: platform === 'linux' && !linuxMonitorSupported ? 'web' : platform,
    usageGranted,
    overlayGranted,
    monitorRunning,
    protectionRequested,
    overrideActive,
    monitorInterrupted,
  });

  const attemptApp = state.selectedApps.find((a) => a.id === attemptAppId) ?? null;
  const attemptEvaluation = attemptApp
    ? evaluateBlockDecision({
        state,
        appId: attemptApp.id,
        nowMs,
        focusSessionRunning,
        activeWait: activeWait?.appId === attemptApp.id ? activeWait : null,
      })
    : null;

  const batteryHint = androidMonitor ? buildDeviceBatteryHint(androidMonitor) : null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col px-5 pt-8 pb-28 lg:pt-10 lg:pb-24">
      {/* One-time permission intro on Android / Windows only (never Web, never during tutorial preview) */}
      {showPermIntro && !isTutorialPreviewActive() ? (
        <BlockerPermissionIntro
          platform={platform}
          permissions={permissions}
          onRefresh={() => void refreshPermissions()}
          onRequest={(id) => {
            void requestBlockerPermission(id).then(() => {
              void refreshPermissions();
            });
          }}
          onComplete={() => {
            markBlockerPermissionIntroSeen();
            setShowPermIntro(false);
          }}
        />
      ) : null}

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
            Distraction Blocker
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {PROTECTION_STATUS_LABELS[runtimeStatus]}
          </p>
        </div>
        <SegmentedControl
          label="Distraction Blocker sections"
          size="sm"
          value={tab}
          onChange={(val) => {
            if (
              val === 'overview' ||
              val === 'apps' ||
              val === 'analytics' ||
              val === 'permissions'
            ) {
              setTab(val);
            }
          }}
        >
          <SegmentedControlItem value="overview" label="Overview" />
          <SegmentedControlItem value="apps" label="Apps" />
          <SegmentedControlItem value="analytics" label="Analytics" />
          <SegmentedControlItem value="permissions" label="Permissions" />
        </SegmentedControl>
      </header>

      {/* Small contextual notice only when permissions are missing/revoked or monitor stopped */}
      {!showPermIntro && (runtimeStatus === 'permissions_missing' || runtimeStatus === 'interrupted') ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-well)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
            <span>
              {runtimeStatus === 'permissions_missing'
                ? 'Required Android permission is turned off. Automatic blocking is paused until it is granted.'
                : 'Background monitoring stopped unexpectedly. Check battery restrictions to keep protection active.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('permissions')}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            Fix permissions
          </button>
        </div>
      ) : null}

      {tab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[var(--ink-muted)]">Focus Lock</p>
                  <p className="text-base font-medium text-[var(--ink-primary)]">
                    {PROTECTION_STATUS_LABELS[runtimeStatus]}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Tied directly to your active Thermometer focus session. Waiting delays never bypass an active focus lock.
                  </p>
                </div>
                <Lock
                  className={
                    runtimeStatus === 'protection_active'
                      ? 'h-5 w-5 shrink-0 text-[var(--accent-teal)]'
                      : 'h-5 w-5 shrink-0 text-[var(--ink-muted)]'
                  }
                  aria-hidden="true"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <Switch
                  label="Enable Focus Lock during focus sessions"
                  value={state.focusLockEnabled}
                  onChange={(checked) =>
                    persistState((prev) => ({ ...prev, focusLockEnabled: checked }))
                  }
                />
                {overrideActive ? (
                  <button
                    type="button"
                    onClick={() =>
                      persistState((prev) => ({ ...prev, manualOverrideUntilMs: null }))
                    }
                    className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                  >
                    Resume protection now
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div>
                <p className="text-xs text-[var(--ink-muted)]">Selected apps</p>
                <p className="mt-1 font-mono text-3xl font-medium text-[var(--ink-primary)] tabular-nums">
                  {state.selectedApps.filter((a) => a.enabled).length}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {state.selectedApps.length} total saved
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('apps')}
                className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'mt-4 w-full' })}
              >
                Manage apps
              </button>
            </div>
          </div>

          {batteryHint && platform === 'android' ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-4 text-xs leading-relaxed text-[var(--ink-muted)]">
              <span className="font-medium text-[var(--ink-secondary)]">Device guidance: </span>
              {batteryHint}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-4 text-xs leading-relaxed text-[var(--ink-muted)]">
              Platform mode:{' '}
              <span className="font-medium text-[var(--ink-secondary)]">
                {platform === 'windows'
                  ? 'Windows desktop (user-mode foreground monitor)'
                  : platform === 'linux'
                    ? linuxMonitorSupported
                      ? 'Linux desktop (X11 EWMH foreground monitor, no root)'
                      : 'Linux desktop (Wayland / limited — global window detection unavailable)'
                    : `Android (${androidMonitor?.manufacturer ?? 'native'} API ${androidMonitor?.sdkInt ?? '?'})`}
              </span>
              . All selections, events, and usage records remain strictly on this device.
            </div>
          )}
        </div>
      ) : null}

      {tab === 'apps' ? (
        <BlockerAppsSection
          platform={platform}
          selectedApps={state.selectedApps}
          discoveredApps={discoveredApps}
          scanning={scanning}
          onScanApps={() => void handleScanApps()}
          onPickExecutable={() => {
            void pickWindowsExecutable().then((picked) => {
              if (!picked) return;
              persistState((prev) => {
                const exists = prev.selectedApps.some(
                  (a) => a.identifier.toLowerCase() === picked.identifier.toLowerCase(),
                );
                if (exists) return prev;
                const nextApp: IBlockerAppTarget = {
                  id: createStableId('app'),
                  platform: 'windows',
                  name: picked.name,
                  identifier: picked.identifier,
                  processName: picked.processName,
                  exePath: picked.exePath,
                  category: picked.category,
                  enabled: true,
                  selectedAtMs: Date.now(),
                  iconDataUrl: picked.iconDataUrl,
                };
                return { ...prev, selectedApps: [nextApp, ...prev.selectedApps] };
              });
              showToast(`Added ${picked.name}.`, 'success');
            });
          }}
          onToggleAddApp={(app) => {
            persistState((prev) => {
              const existing = prev.selectedApps.find(
                (a) =>
                  a.platform === app.platform &&
                  a.identifier.toLowerCase() === app.identifier.toLowerCase(),
              );
              if (existing) {
                return {
                  ...prev,
                  selectedApps: prev.selectedApps.filter((a) => a.id !== existing.id),
                };
              }
              const nextApp: IBlockerAppTarget = {
                id: createStableId('app'),
                platform: app.platform,
                name: app.name,
                identifier: app.identifier,
                exePath: app.exePath,
                processName: app.processName,
                packageName: app.packageName,
                category: app.category,
                enabled: true,
                selectedAtMs: Date.now(),
                isRecommended: app.isRecommended,
                iconDataUrl: app.iconDataUrl,
              };
              return { ...prev, selectedApps: [nextApp, ...prev.selectedApps] };
            });
          }}
          onToggleAppEnabled={(appId) =>
            persistState((prev) => ({
              ...prev,
              selectedApps: prev.selectedApps.map((a) =>
                a.id === appId ? { ...a, enabled: !a.enabled } : a,
              ),
            }))
          }
          onRemoveApp={(appId) =>
            persistState((prev) => ({
              ...prev,
              selectedApps: prev.selectedApps.filter((a) => a.id !== appId),
            }))
          }
        />
      ) : null}

      {tab === 'analytics' ? (
        <BlockerAnalyticsSection
          state={state}
          nowMs={nowMs}
          focusDurationMinutes={settings.focusDurationMinutes}
          completedFocusSessions={completedFocusSessions}
        />
      ) : null}

      {tab === 'permissions' ? (
        <BlockerPermissionsSection
          permissions={permissions}
          loading={loadingPerms}
          onRefresh={() => void refreshPermissions()}
          onRequest={(id) => {
            void requestBlockerPermission(id).then(() => {
              void refreshPermissions();
            });
          }}
          onDisableStartup={() => {
            void disableWindowsAutoStartup().then(() => {
              void refreshPermissions();
            });
          }}
        />
      ) : null}

      <BlockedAttemptModal
        open={Boolean(attemptApp && attemptEvaluation)}
        app={attemptApp}
        evaluation={attemptEvaluation}
        defaultDelayMinutes={state.defaultDelayMinutes}
        onStartWait={(delayMinutes) => {
          if (!attemptApp) return;
          const now = Date.now();
          setActiveWait({
            appId: attemptApp.id,
            startedAtMs: now,
            expiresAtMs: now + delayMinutes * 60_000,
            delayMinutes,
          });
          if (delayMinutes > 0) {
            persistState((prev) => ({
              ...prev,
              events: [
                ...prev.events,
                {
                  id: createStableId('evt'),
                  appId: attemptApp.id,
                  appName: attemptApp.name,
                  type: 'wait_started',
                  timestampMs: now,
                  profileId: attemptEvaluation?.primaryProfile?.id ?? null,
                  focusSessionId: null,
                  delayMinutes,
                  overridden: false,
                },
              ],
            }));
          }
        }}
        onConfirmOverride={() => {
          if (!attemptApp) return;
          const now = Date.now();
          persistState((prev) => ({
            ...prev,
            manualOverrideUntilMs: computeOverrideUntilMs(now, 15),
            events: [
              ...prev.events,
              {
                id: createStableId('evt'),
                appId: attemptApp.id,
                appName: attemptApp.name,
                type: 'override',
                timestampMs: now,
                profileId: attemptEvaluation?.primaryProfile?.id ?? null,
                focusSessionId: focusTimer.sessionStartedAtMs
                  ? String(focusTimer.sessionStartedAtMs)
                  : null,
                delayMinutes: 0,
                overridden: true,
              },
            ],
          }));
          setActiveWait(null);
          setAttemptAppId(null);
          showToast('Protection paused for 15 minutes. Override recorded.', 'neutral');
        }}
        onOpenApp={() => {
          if (!attemptApp) return;
          void launchBlockedTargetApp({
            exePath: attemptApp.exePath,
            packageName: attemptApp.packageName,
          }).then((res) => {
            if (!res.ok) showToast(res.message ?? 'Could not open application.', 'warning');
          });
          setActiveWait(null);
          setAttemptAppId(null);
        }}
        onDismiss={() => setAttemptAppId(null)}
      />
    </div>
  );
}
