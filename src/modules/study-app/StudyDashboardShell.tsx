import { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import { StudyStoreProvider, useStudyStore } from './hooks/useStudyStore';
import { DashboardNav } from './components/DashboardNav';
import { ReminderBanner } from './components/ReminderBanner';
import { ThemeBackdrop } from './components/ThemeBackdrop';
import { SettingsPanel } from './components/SettingsPanel';
import { MusicPopover } from './components/MusicPopover';
import { FocusView } from './views/FocusView';
import { BreakView } from './views/BreakView';
import { AnalyticsView } from './views/AnalyticsView';
import { ScheduleView } from './views/ScheduleView';
import { ThermometerLogo } from '@/shared/ui';
import { SITE_CONFIG } from '@/shared/constants/site';
import { isDesktopApp, isDesktopEntryMode, registerDesktopEventListener } from '@/shared/platform/desktop';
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
  const startRedirectDoneRef = useRef(false);

  const normalizedPath = location.pathname.replace(/\/+$/, '');
  const isBreakRoute = normalizedPath === '/app/break';
  const isFocusRoute = normalizedPath === '/app';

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
        if (!isFocusRoute) navigate('/app');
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

  // Configure Android status bar, notification taps, and hardware back button.
  useEffect(() => {
    if (!ready || !isAndroidNative()) return;
    void configureAndroidStatusBar();

    let disposed = false;
    let unlistenTap: (() => void) | null = null;
    let unlistenLifecycle: (() => void) | null = null;

    void registerAndroidNotificationTapListener(() => {
      navigate('/app/schedule');
    }).then((fn) => {
      if (!fn) return;
      if (disposed) fn();
      else unlistenTap = fn;
    });

    void registerAndroidLifecycleListeners({
      onBackButton: () => {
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
      unlistenLifecycle?.();
    };
  }, [activeOverlay, closeOverlays, exitFocusMode, focusMode, moreOpen, navigate, ready]);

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

      {/* Minimal top-left identity & return link (hidden in Focus Mode) */}
      {!focusMode ? (
        <div
          inert={moreOpen}
          className={cn(
            'z-20 flex items-center gap-3',
            isFocusRoute || isBreakRoute
              ? 'fixed top-3 left-4 sm:top-4 sm:left-5 xl:left-8'
              : 'sticky top-0 border-b border-[var(--border-subtle)] bg-[var(--surface-nav)] px-4 py-2.5 backdrop-blur-md sm:px-5 xl:px-8',
          )}
        >
          <Link
            to={isFocusRoute ? (isDesktopEntryMode() ? '/app' : SITE_CONFIG.routes.home) : '/app'}
            aria-label={
              isFocusRoute
                ? isDesktopEntryMode()
                  ? 'Thermometer Focus'
                  : 'Back to Thermometer home'
                : 'Back to Focus timer'
            }
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 py-1.5 text-[var(--ink-secondary)] transition-colors duration-200 hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
          >
            {isFocusRoute ? (
              <ThermometerLogo size="sm" />
            ) : (
              <>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-medium">Focus</span>
              </>
            )}
          </Link>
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
              <Route path="*" element={<FocusView />} />
            </Routes>
          </div>
        )}
      </main>

      {/* Non-blocking floating overlays mounted outside Routes so timer & view never reset */}
      {ready && !focusMode ? (
        <>
          <SettingsPanel />
          <MusicPopover />
        </>
      ) : null}

      {!focusMode ? <DashboardNav moreOpen={moreOpen} onMoreOpenChange={setMoreOpen} /> : null}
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
