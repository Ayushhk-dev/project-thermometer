import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  Coffee,
  Maximize2,
  Music2,
  Settings,
  Timer,
} from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { useStudyStore } from '../hooks/useStudyStore';

const DESTINATIONS = [
  { label: 'Focus', to: '/app', icon: Timer },
  { label: 'Break', to: '/app/break', icon: Coffee },
  { label: 'Analytics', to: '/app/analytics', icon: BarChart3 },
  { label: 'Schedule', to: '/app/schedule', icon: CalendarDays },
] as const;

function isRouteActive(pathname: string, target: string): boolean {
  const normalized = pathname.replace(/\/+$/, '');
  if (target === '/app') return normalized === '/app';
  return normalized === target;
}

export interface IDashboardNavProps {
  moreOpen?: boolean;
  onMoreOpenChange?: (open: boolean) => void;
}

export function DashboardNav(_props: IDashboardNavProps = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeOverlay,
    toggleSettings,
    toggleMusic,
    closeOverlays,
    toggleFocusMode,
    audio,
    prepareBreakFromFocus,
  } = useStudyStore();

  // Brief floating label shown only on mobile after tapping an icon (never on desktop hover/click).
  const [mobileHint, setMobileHint] = useState<string | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const flashMobileHint = (label: string) => {
    setMobileHint(label);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setMobileHint(null), 1400);
  };

  const audioPlaying = audio.channel !== null && !audio.muted;
  const settingsOpen = activeOverlay === 'settings';
  const musicOpen = activeOverlay === 'music';

  const desktopBtnClass = (active: boolean) =>
    cn(
      'relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]',
      active
        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
        : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]',
    );

  const mobileBtnClass = (active: boolean) =>
    cn(
      'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]',
      active
        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
        : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]',
    );

  return (
    <>
      {/* Desktop persistent compact icon-only split bottom navigation (no tooltips) */}
      <nav
        aria-label="Dashboard navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden items-end justify-between gap-4 px-5 pb-4 lg:flex xl:px-7"
      >
        {/* Bottom-left group: Settings, Music */}
        <div
          style={{
            borderRadius: '0.875rem',
            backdropFilter: 'blur(var(--surface-blur))',
          }}
          className="pointer-events-auto flex items-center gap-0.5 border border-[var(--border-subtle)] bg-[var(--surface-nav)] p-1 shadow-[var(--shadow-nav)]"
        >
          <button
            type="button"
            data-overlay-trigger="settings"
            aria-label="Settings"
            aria-expanded={settingsOpen}
            aria-controls={settingsOpen ? 'settings-control-panel' : undefined}
            onClick={() => toggleSettings()}
            className={desktopBtnClass(settingsOpen)}
          >
            <Settings className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
          </button>

          <button
            type="button"
            data-overlay-trigger="music"
            aria-label={audioPlaying ? 'Music (playing)' : 'Music'}
            aria-expanded={musicOpen}
            aria-controls={musicOpen ? 'music-popover' : undefined}
            onClick={toggleMusic}
            className={desktopBtnClass(musicOpen)}
          >
            <span className="relative">
              <Music2 className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
              {audioPlaying ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent-teal)]"
                />
              ) : null}
            </span>
          </button>
        </div>

        {/* Bottom-right group: Focus, Break, Analytics, Schedule, Focus Mode */}
        <div
          style={{
            borderRadius: '0.875rem',
            backdropFilter: 'blur(var(--surface-blur))',
          }}
          className="pointer-events-auto flex items-center gap-0.5 border border-[var(--border-subtle)] bg-[var(--surface-nav)] p-1 shadow-[var(--shadow-nav)]"
        >
          {DESTINATIONS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(location.pathname, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  closeOverlays();
                  if (item.to === '/app/break') {
                    prepareBreakFromFocus();
                  }
                }}
                className={desktopBtnClass(active)}
              >
                <Icon className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
              </Link>
            );
          })}

          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" />

          <button
            type="button"
            aria-label="Focus Mode"
            onClick={() => {
              if (!isRouteActive(location.pathname, '/app')) {
                navigate('/app');
              }
              void toggleFocusMode();
            }}
            className={desktopBtnClass(false)}
          >
            <Maximize2 className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
      </nav>

      {/* Mobile compact floating icon-only dock — all controls directly accessible, zero "More" menu */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-1.5 px-2 pb-[calc(0.65rem+env(safe-area-inset-bottom))] lg:hidden"
      >
        {mobileHint ? (
          <span
            aria-live="polite"
            className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)] shadow-[var(--shadow-nav)]"
          >
            {mobileHint}
          </span>
        ) : null}

        <div className="pointer-events-auto flex max-w-full items-center gap-1">
          {/* Left compact pills: Settings, Music */}
          <div
            style={{ backdropFilter: 'blur(var(--surface-blur))' }}
            className="flex items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-nav)] p-1 shadow-[var(--shadow-nav)]"
          >
            <button
              type="button"
              data-overlay-trigger="settings"
              aria-label="Settings"
              aria-expanded={settingsOpen}
              aria-controls={settingsOpen ? 'settings-control-panel' : undefined}
              onClick={() => {
                toggleSettings();
                flashMobileHint('Settings');
              }}
              className={mobileBtnClass(settingsOpen)}
            >
              <Settings className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
            </button>

            <button
              type="button"
              data-overlay-trigger="music"
              aria-label={audioPlaying ? 'Music (playing)' : 'Music'}
              aria-expanded={musicOpen}
              aria-controls={musicOpen ? 'music-popover' : undefined}
              onClick={() => {
                toggleMusic();
                flashMobileHint('Music');
              }}
              className={mobileBtnClass(musicOpen)}
            >
              <span className="relative">
                <Music2 className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
                {audioPlaying ? (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent-teal)]"
                  />
                ) : null}
              </span>
            </button>
          </div>

          {/* Right compact pill: Focus, Break, Analytics, Schedule, Focus Mode */}
          <div
            style={{ backdropFilter: 'blur(var(--surface-blur))' }}
            className="flex items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-nav)] p-1 shadow-[var(--shadow-nav)]"
          >
            {DESTINATIONS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(location.pathname, item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    closeOverlays();
                    flashMobileHint(item.label);
                    if (item.to === '/app/break') {
                      prepareBreakFromFocus();
                    }
                  }}
                  className={mobileBtnClass(active)}
                >
                  <Icon className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
                </Link>
              );
            })}

            <button
              type="button"
              aria-label="Focus Mode"
              onClick={() => {
                flashMobileHint('Focus Mode');
                if (!isRouteActive(location.pathname, '/app')) {
                  navigate('/app');
                }
                void toggleFocusMode();
              }}
              className={mobileBtnClass(false)}
            >
              <Maximize2 className="h-[15px] w-[15px]" strokeWidth={1.7} aria-hidden="true" />
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}
