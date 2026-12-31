import { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import { StudyStoreProvider, useStudyStore } from './hooks/useStudyStore';
import { DashboardNav } from './components/DashboardNav';
import { DashboardSidebar } from './components/DashboardSidebar';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { ReminderBanner } from './components/ReminderBanner';
import { AndroidOnboardingOverlay } from './onboarding/AndroidOnboardingOverlay';
import { ThemeBackdrop } from './components/ThemeBackdrop';
import { SettingsPanel } from './components/SettingsPanel';
import { MusicPopover } from './components/MusicPopover';
import { FocusView } from './views/FocusView';
import { BreakView } from './views/BreakView';
import { AnalyticsView } from './views/AnalyticsView';
import { ScheduleView } from './views/ScheduleView';
import { FocusTogetherView } from './views/FocusTogetherView';
import { DistractionBlockerView } from './views/DistractionBlockerView';
import { WorkspaceView } from './views/WorkspaceView';
import { WorkspaceTimerView } from './views/WorkspaceTimerView';
import { saveActiveWorkspaceId } from './engine/workspace';
import { getThemeDefinition } from './themes/themes';
import { BLOCKER_KV_KEY, sanitizeBlockerState, type IBlockerState } from './engine/blockerPolicy';
import { getKv } from './storage/db';
import { isDesktopApp, registerDesktopEventListener } from '@/shared/platform/desktop';
import {
  getBlockerPlatform,
  registerBlockerAttemptListener,
  syncNativeBlockerMonitor,
} from '@/shared/platform/blockerBridge';
import {
  configureAndroidStatusBar,
  isAndroidNative,
  registerAndroidLifecycleListeners,
  registerAndroidNotificationTapListener,
} from '@/shared/platform/android';
import { cn } from '@/shared/utils/cn';
import type { SettingsTabId } from './types/domain';

const LEGACY_OVERLAY_ROUTES: Record<string, { overlay: 'settings'; tab: SettingsTabId } | { overlay: 'music' }> = {
  '/app/settings': { overlay: 'settings', tab: 'general' },
  '/app/themes': { overlay: 'settings', tab: 'appearance' },
  '/app/backup': { overlay: 'settings', tab: 'data' },
  '/app/music': { overlay: 'music' },
};

function DashboardShellInner() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    ready,
    focusMode,
    focusTimer,
    breakTimer,
    settings,
    sessions,
    tasks,
    openSettings,
    toggleSettings,
    toggleMusic,
    closeOverlays,
    exitFocusMode,
    toggleFocusMode,
    startFocus,
    pauseFocus,
    resumeFocus,
    startBreak,
    pauseBreak,
    resumeBreak,
    activeOverlay,
  } = useStudyStore();
  const [moreOpen, setMoreOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const startRedirectDoneRef = useRef(false);

  const normalizedPath = location.pathname.replace(/\/+$/, '');
  const isBreakRoute = normalizedPath === '/app/break';
  const isFocusRoute = normalizedPath === '/app';
  const isWorkspaceRoute = normalizedPath.startsWith('/app/workspace');
  const isTogetherRoute = normalizedPath.startsWith('/app/together');
  const isBlockerRoute = normalizedPath.startsWith('/app/blocker');

  // Ctrl+Shift+Alt toggles Quick Capture inside the workspace.
  useEffect(() => {
    if (!ready) return;
    const onShortcut = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const isModifierChord =
        event.ctrlKey &&
        event.shiftKey &&
        event.altKey &&
        !event.metaKey &&
        (event.key === 'Control' || event.key === 'Shift' || event.key === 'Alt');
      if (isModifierChord) {
        event.preventDefault();
        setQuickCaptureOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [ready]);

  // Calm keyboard shortcuts on Focus & Break (ignored while typing or using modifier keys).
  useEffect(() => {
    if (!ready) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === ' ' && (isFocusRoute || isBreakRoute) && activeOverlay === 'none' && !moreOpen) {
        if (target && (target.tagName === 'BUTTON' || target.tagName === 'A')) return;
        event.preventDefault();
        if (isBreakRoute) {
          if (breakTimer.status === 'running') pauseBreak();
          else if (breakTimer.status === 'paused') resumeBreak();
          else startBreak();
        } else {
          if (focusTimer.status === 'running') pauseFocus();
          else if (focusTimer.status === 'paused' || focusTimer.status === 'interrupted') resumeFocus();
          else startFocus();
        }
      } else if (key === 'f' && activeOverlay === 'none' && !moreOpen) {
        event.preventDefault();
        if (!isFocusRoute && !isWorkspaceRoute) navigate('/app');
        void toggleFocusMode();
      } else if (key === 'm' && !focusMode && !moreOpen) {
        event.preventDefault();
        toggleMusic();
      } else if (key === 's' && !focusMode && !moreOpen) {
        event.preventDefault();
        toggleSettings();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeOverlay,
    breakTimer.status,
    focusMode,
    focusTimer.status,
    isBreakRoute,
    isFocusRoute,
    isWorkspaceRoute,
    moreOpen,
    navigate,
    pauseBreak,
    pauseFocus,
    ready,
    resumeBreak,
    resumeFocus,
    startBreak,
    startFocus,
    toggleFocusMode,
    toggleMusic,
    toggleSettings,
  ]);

  // Seamlessly convert legacy full-page overlay URLs into non-blocking overlays over the workspace.
  useEffect(() => {
    if (!ready) return;
    const match = LEGACY_OVERLAY_ROUTES[normalizedPath];
    if (!match) return;
    navigate('/app', { replace: true });
    if (match.overlay === 'settings') {
      openSettings(match.tab);
    } else if (activeOverlay !== 'music') {
      toggleMusic();
    }
  }, [activeOverlay, navigate, normalizedPath, openSettings, ready, toggleMusic]);

  // Clear active workspace marker when navigating back to the normal Home dashboard.
  useEffect(() => {
    if (isFocusRoute) {
      saveActiveWorkspaceId(null);
    }
  }, [isFocusRoute]);

  // Honor user-chosen default start screen once on initial dashboard mount.
  useEffect(() => {
    if (!ready || startRedirectDoneRef.current) return;
    startRedirectDoneRef.current = true;
    if (normalizedPath === '/app' && settings.startDestination !== 'focus') {
      navigate(`/app/${settings.startDestination}`, { replace: true });
    }
  }, [navigate, normalizedPath, ready, settings.startDestination]);

  // Open Schedule directly when user clicks a native Windows scheduled notification.
  useEffect(() => {
    if (!ready || !isDesktopApp()) return;
    let disposed = false;
    let unlisten: (() => void) | null = null;
    void registerDesktopEventListener('thermometer://open-task', () => {
      navigate('/app/schedule');
    }).then((fn) => {
      if (!fn) return;
      if (disposed) fn();
      else unlisten = fn;
    });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [navigate, ready]);

  // Scope platform-specific CSS (e.g. compact Android-only Settings typography).
  useEffect(() => {
    if (isAndroidNative()) {
      document.documentElement.setAttribute('data-tm-platform', 'android');
    } else if (isDesktopApp()) {
      document.documentElement.setAttribute('data-tm-platform', 'windows');
    } else {
      document.documentElement.removeAttribute('data-tm-platform');
    }
  }, []);

  // Global native blocker monitor sync strictly gated by normal running Focus sessions
  // (never active during idle, paused, or breaks).
  useEffect(() => {
    if (!ready) return;
    const platform = getBlockerPlatform();
    if (platform === 'web') return;

    const focusRunning = focusTimer.status === 'running' && focusTimer.kind === 'focus';
    void getKv<IBlockerState>(BLOCKER_KV_KEY).then((raw) => {
      const blocker = sanitizeBlockerState(raw);
      const overrideActive =
        blocker.manualOverrideUntilMs !== null && blocker.manualOverrideUntilMs > Date.now();
      const blockedProcesses = blocker.selectedApps
        .filter((a) => a.enabled && (a.platform === 'windows' || a.platform === 'linux'))
        .map((a) => (a.processName ?? a.identifier).toLowerCase());
      const blockedPackages = blocker.selectedApps
        .filter((a) => a.enabled && a.platform === 'android')
        .map((a) => (a.packageName ?? a.identifier).toLowerCase());
      const hasTargets =
        platform === 'android' ? blockedPackages.length > 0 : blockedProcesses.length > 0;
      const shouldMonitor = focusRunning && blocker.focusLockEnabled && !overrideActive && hasTargets;
      void syncNativeBlockerMonitor({
        active: shouldMonitor,
        blockedProcesses,
        blockedPackages,
      });
    });
  }, [focusTimer.kind, focusTimer.status, ready]);

  // Configure Android status bar (synced to active theme), notification taps, blocker redirects, and hardware back button.
  useEffect(() => {
    if (!ready || !isAndroidNative()) return;
    const theme = getThemeDefinition(settings.themeId);
    void configureAndroidStatusBar(theme.previewVoid);
  }, [ready, settings.themeId]);

  // Also redirect desktop (Windows / Linux) to /app/blocker when a blocked attempt arrives during Focus.
  useEffect(() => {
    if (!ready || !isDesktopApp()) return;
    let disposed = false;
    let unlistenBlocker: (() => void) | null = null;
    void registerBlockerAttemptListener(() => {
      if (focusTimer.status !== 'running' || focusTimer.kind !== 'focus') return;
      if (!location.pathname.startsWith('/app/blocker')) {
        navigate('/app/blocker');
      }
    }).then((fn) => {
      if (!fn) return;
      if (disposed) fn();
      else unlistenBlocker = fn;
    });
    return () => {
      disposed = true;
      unlistenBlocker?.();
    };
  }, [focusTimer.kind, focusTimer.status, location.pathname, navigate, ready]);

  useEffect(() => {
    if (!ready || !isAndroidNative()) return;

    let disposed = false;
    let unlistenTap: (() => void) | null = null;
    let unlistenBlocker: (() => void) | null = null;
    let unlistenLifecycle: (() => void) | null = null;

    void registerAndroidNotificationTapListener(() => {
      navigate('/app/schedule');
    }).then((fn) => {
      if (!fn) return;
      if (disposed) fn();
      else unlistenTap = fn;
    });

    void registerBlockerAttemptListener(() => {
      if (focusTimer.status !== 'running' || focusTimer.kind !== 'focus') return;
      if (!location.pathname.startsWith('/app/blocker')) {
        navigate('/app/blocker');
      }
    }).then((fn) => {
      if (!fn) return;
      if (disposed) fn();
      else unlistenBlocker = fn;
    });

    void registerAndroidLifecycleListeners({
      onBackButton: () => {
        if (quickCaptureOpen) {
          setQuickCaptureOpen(false);
          return true;
        }
        if (sidebarOpen) {
          setSidebarOpen(false);
          return true;
        }
        if (moreOpen) {
          setMoreOpen(false);
          return true;
        }
        if (activeOverlay !== 'none') {
          closeOverlays();
          return true;
        }
        if (focusMode) {
          void exitFocusMode();
          return true;
        }
        return false;
      },
    }).then((fn) => {
      if (disposed) fn();
      else unlistenLifecycle = fn;
    });

    return () => {
      disposed = true;
      unlistenTap?.();
      unlistenBlocker?.();
      unlistenLifecycle?.();
    };
  }, [activeOverlay, closeOverlays, exitFocusMode, focusMode, focusTimer.kind, focusTimer.status, location.pathname, moreOpen, navigate, quickCaptureOpen, ready, sidebarOpen]);

  return (
    <div className="dashboard-shell relative flex min-h-svh w-full flex-col">
      {/* Full-bleed atmospheric theme world (stays mounted across routes & overlays) */}
      <ThemeBackdrop
        themeId={settings.themeId}
        mode={settings.themeBackgroundMode}
        isBreak={isBreakRoute}
        calmMode={focusMode}
      />

      <ReminderBanner />

      {/* Minimal top-left sidebar trigger (logo & brand live inside the sidebar) */}
      {!focusMode ? (
        <div
          inert={moreOpen}
          className={cn(
            'flex items-center gap-2',
            sidebarOpen ? 'z-50' : 'z-20',
            isFocusRoute || isBreakRoute || isTogetherRoute || isWorkspaceRoute || isBlockerRoute
              ? 'fixed top-3 left-4 sm:top-4 sm:left-5 xl:left-8'
              : 'sticky top-0 border-b border-[var(--border-subtle)] bg-[var(--surface-nav)] px-4 py-2.5 sm:px-5 xl:px-8',
          )}
        >
          <DashboardSidebar
            open={sidebarOpen}
            onOpenChange={setSidebarOpen}
            onOpenQuickCapture={() => setQuickCaptureOpen(true)}
          />
          {!isFocusRoute && !isBreakRoute && !isTogetherRoute && !isWorkspaceRoute && !isBlockerRoute ? (
            <Link
              to="/app"
              aria-label="Back to Focus timer"
              className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 py-1 text-[var(--ink-secondary)] transition-colors duration-200 hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-medium">Focus</span>
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Full workspace destinations (crossfade transition only between destinations) */}
      <main
        id="main-content"
        tabIndex={-1}
        inert={moreOpen}
        className={cn(
          'relative z-10 flex w-full flex-1 flex-col outline-none',
          isFocusRoute || isBreakRoute ? 'justify-center pb-20 lg:pb-16' : '',
        )}
      >
        {!ready ? (
          <div className="flex flex-1 items-center justify-center py-24 text-sm text-[var(--ink-muted)]">
            Loading workspace…
          </div>
        ) : (
          <div key={normalizedPath} className="dashboard-view-enter flex flex-1 flex-col">
            <Routes>
              <Route index element={<FocusView />} />
              <Route path="break" element={<BreakView />} />
              <Route path="analytics" element={<AnalyticsView />} />
              <Route path="schedule" element={<ScheduleView />} />
              <Route path="blocker" element={<DistractionBlockerView />} />
              <Route path="workspace" element={<WorkspaceView />} />
              <Route path="workspace/:workspaceId" element={<WorkspaceTimerView />} />
              <Route path="together" element={<FocusTogetherView />} />
              <Route path="*" element={<FocusView />} />
            </Routes>
          </div>
        )}
      </main>

      {/* Non-blocking floating overlays mounted outside Routes so timer & view never reset */}
      {ready && !focusMode ? (
        <>
          <SettingsPanel />
          <MusicPopover centered={isTogetherRoute || isWorkspaceRoute} />
        </>
      ) : null}

      {ready ? (
        <QuickCaptureModal open={quickCaptureOpen} onClose={() => setQuickCaptureOpen(false)} />
      ) : null}

      {ready && (isAndroidNative() || isDesktopApp()) ? (
        <AndroidOnboardingOverlay
          hasExistingUserData={
            sessions.length > 0 || tasks.length > 0 || settings.themeId !== 'abyss'
          }
        />
      ) : null}

      {!focusMode && !isTogetherRoute && !isWorkspaceRoute && !isBlockerRoute ? (
        <DashboardNav moreOpen={moreOpen} onMoreOpenChange={setMoreOpen} />
      ) : null}
    </div>
  );
}

export function StudyDashboardRoutes() {
  return (
    <Theme theme={neutralTheme} mode="dark">
      <StudyStoreProvider>
        <DashboardShellInner />
      </StudyStoreProvider>
    </Theme>
  );
}
