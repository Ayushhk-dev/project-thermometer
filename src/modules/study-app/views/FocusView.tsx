import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coffee, Flame, Minimize2, Pause, Play, RotateCcw, X } from 'lucide-react';
import { Kbd } from '@astryxdesign/core/Kbd';
import { useStudyStore } from '../hooks/useStudyStore';
import { getElapsedMs, getRemainingMs, getTimerProgress } from '../engine/timer';
import { toLocalDateKey } from '../engine/streaks';
import { getThemeDefinition } from '../themes/themes';
import { TimerDial } from '../components/TimerDial';
import { SessionLabelEditor } from '../components/SessionLabelEditor';
import { buttonClasses } from '@/shared/ui';

function getGreeting(nowMs: number, userName: string): string {
  const hour = new Date(nowMs).getHours();
  const base =
    hour < 5
      ? 'Quiet night hours'
      : hour < 12
        ? 'Good morning'
        : hour < 17
          ? 'Good afternoon'
          : hour < 22
            ? 'Good evening'
            : 'Late focus';
  const trimmed = userName.trim();
  return trimmed ? `${base}, ${trimmed}` : base;
}

function formatReadableDate(nowMs: number): string {
  const date = new Date(nowMs);
  return date.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function FocusView() {
  const {
    nowMs,
    focusTimer,
    sessions,
    settings,
    streak,
    focusMode,
    fullscreenSupported,
    isFullscreen,
    recoveredSessionBanner,
    dismissRecoveredBanner,
    startFocus,
    pauseFocus,
    resumeFocus,
    resetFocus,
    setFocusLabel,
    exitFocusMode,
    prepareBreakFromFocus,
  } = useStudyStore();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const resetTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmSaveRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirmResetOpen && (focusTimer.status === 'completed' || focusTimer.status === 'idle')) {
      setConfirmResetOpen(false);
    }
  }, [confirmResetOpen, focusTimer.status]);

  useEffect(() => {
    if (confirmResetOpen) {
      confirmSaveRef.current?.focus();
    }
  }, [confirmResetOpen]);

  const closeResetConfirm = () => {
    setConfirmResetOpen(false);
    window.requestAnimationFrame(() => resetTriggerRef.current?.focus());
  };

  const theme = getThemeDefinition(settings.themeId);
  const remainingMs = getRemainingMs(focusTimer, nowMs);
  const elapsedMs = getElapsedMs(focusTimer, nowMs);
  const progress = getTimerProgress(focusTimer, nowMs);

  const hideDecor = focusMode && settings.focusModeHideDecor;
  const showHeaderContext = !hideDecor && (settings.greetingEnabled || settings.showDateOnFocus);

  const todayKey = toLocalDateKey(nowMs);
  const completedTodayCount = useMemo(
    () =>
      sessions.filter(
        (s) => s.kind === 'focus' && s.status === 'completed' && toLocalDateKey(s.startedAtMs) === todayKey,
      ).length,
    [sessions, todayKey],
  );
  const cycleCount = settings.longBreakInterval > 0 ? settings.longBreakInterval : 4;
  const filledDots = completedTodayCount % cycleCount;
  const goalPct =
    streak.dailyGoalMinutes > 0
      ? Math.min(100, Math.round((streak.todayMinutes / streak.dailyGoalMinutes) * 100))
      : 0;

  const statusLabel =
    focusTimer.status === 'running'
      ? 'Focusing'
      : focusTimer.status === 'paused'
        ? 'Paused'
        : focusTimer.status === 'completed'
          ? 'Session complete'
          : focusTimer.status === 'interrupted'
            ? 'Interrupted'
            : 'Ready';

  const handleResetClick = () => {
    if (
      (focusTimer.status === 'running' ||
        focusTimer.status === 'paused' ||
        focusTimer.status === 'interrupted') &&
      elapsedMs >= 1_000
    ) {
      setConfirmResetOpen(true);
      return;
    }
    resetFocus(false);
  };

  return (
    <div className="relative flex min-h-full w-full flex-col items-center justify-center px-5 pt-14 pb-24 sm:pt-14 sm:pb-24 lg:py-10">
      <h1 className="sr-only">Focus timer</h1>

      {/* Subtle recovered-session notice (never blocks the timer) */}
      {recoveredSessionBanner && !hideDecor ? (
        <div
          role="status"
          className="mb-4 flex w-full max-w-md items-center justify-between gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-panel)] py-1.5 pr-1.5 pl-4 text-xs text-[var(--ink-secondary)] backdrop-blur-md"
        >
          <span>{recoveredSessionBanner}</span>
          <button
            type="button"
            onClick={dismissRecoveredBanner}
            aria-label="Dismiss recovery notice"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:h-7 lg:w-7"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Ambient personal context: date/day & calm time-aware greeting */}
      {showHeaderContext ? (
        <div className="mb-4 flex flex-col items-center text-center sm:mb-6">
          {settings.showDateOnFocus ? (
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {formatReadableDate(nowMs)}
            </p>
          ) : null}
          {settings.greetingEnabled ? (
            <p
              style={{ fontFamily: 'var(--font-display)' }}
              className="mt-1 text-xl font-medium tracking-[-0.02em] text-[var(--ink-primary)] sm:text-2xl"
            >
              {getGreeting(nowMs, settings.userName)}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Minimalist centered focus stage */}
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        <div className="mb-3 flex min-h-[36px] w-full items-center justify-center sm:mb-4">
          <SessionLabelEditor
            label={focusTimer.label}
            onSave={(nextLabel) => setFocusLabel(nextLabel)}
          />
        </div>

        <TimerDial
          remainingMs={remainingMs}
          progress={progress}
          statusLabel={statusLabel}
          tone="focus"
          variant={theme.dialVariant}
        />

        {/* Quiet Pomodoro cycle indicator dots */}
        {!hideDecor && cycleCount > 1 ? (
          <div
            className="mt-3 flex items-center gap-2"
            aria-label={`Completed ${filledDots} of ${cycleCount} sessions before long break`}
          >
            {Array.from({ length: cycleCount }, (_, idx) => {
              const filled = idx < filledDots;
              return (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={
                    filled
                      ? 'h-1.5 w-4 rounded-full bg-[var(--accent-teal)] transition-colors duration-300'
                      : 'h-1.5 w-1.5 rounded-full bg-[var(--border-strong)] transition-colors duration-300'
                  }
                />
              );
            })}
          </div>
        ) : null}

        {/* Essential timer controls */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-7">
          {focusTimer.status === 'idle' || focusTimer.status === 'completed' ? (
            <button
              type="button"
              onClick={startFocus}
              className={buttonClasses({
                variant: 'primary',
                size: 'lg',
                className: 'min-w-[152px]',
              })}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {focusTimer.status === 'completed' ? 'Start again' : 'Start'}
            </button>
          ) : null}

          {focusTimer.status === 'running' ? (
            <button
              type="button"
              onClick={pauseFocus}
              className={buttonClasses({
                variant: 'primary',
                size: 'lg',
                className: 'min-w-[152px]',
              })}
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pause
            </button>
          ) : null}

          {focusTimer.status === 'paused' || focusTimer.status === 'interrupted' ? (
            <button
              type="button"
              onClick={resumeFocus}
              className={buttonClasses({
                variant: 'primary',
                size: 'lg',
                className: 'min-w-[152px]',
              })}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Resume
            </button>
          ) : null}

          {focusTimer.status !== 'idle' ? (
            <button
              ref={resetTriggerRef}
              type="button"
              onClick={handleResetClick}
              aria-label="Reset focus timer"
              className={buttonClasses({
                variant: 'secondary',
                size: 'lg',
                className: 'px-4',
              })}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}

          {focusTimer.status === 'completed' && !focusMode ? (
            <Link
              to="/app/break"
              onClick={prepareBreakFromFocus}
              className={buttonClasses({
                variant: 'secondary',
                size: 'lg',
                className: 'px-4',
              })}
            >
              <Coffee className="h-4 w-4" aria-hidden="true" />
              Take break
            </Link>
          ) : null}
        </div>

        {/* Inline reset confirmation for mid-session resets */}
        {confirmResetOpen ? (
          <div
            role="group"
            aria-label="Reset unfinished session"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeResetConfirm();
              }
            }}
            className="mt-5 flex w-full max-w-sm flex-col gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-4 text-left backdrop-blur-md"
          >
            <p className="text-xs leading-5 text-[var(--ink-secondary)]">
              Save the elapsed time as an interrupted session in your history, or discard it?
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                ref={confirmSaveRef}
                type="button"
                onClick={() => {
                  resetFocus(true);
                  setConfirmResetOpen(false);
                }}
                className={buttonClasses({
                  variant: 'primary',
                  size: 'sm',
                  className: 'min-h-11 lg:min-h-9',
                })}
              >
                Save &amp; reset
              </button>
              <button
                type="button"
                onClick={() => {
                  resetFocus(false);
                  setConfirmResetOpen(false);
                }}
                className={buttonClasses({
                  variant: 'secondary',
                  size: 'sm',
                  className: 'min-h-11 lg:min-h-9',
                })}
              >
                Discard
              </button>
              <button
                type="button"
                onClick={closeResetConfirm}
                className={buttonClasses({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'min-h-11 lg:min-h-9',
                })}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        {/* Subtle daily focus progress + single quiet streak indicator */}
        {!hideDecor && settings.showStreakOnFocus ? (
          <Link
            to="/app/analytics"
            aria-label={`${streak.currentStreak} day streak, ${streak.todayMinutes} of ${streak.dailyGoalMinutes} minutes today`}
            className="mt-6 flex min-h-11 items-center gap-3 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-1.5 text-xs text-[var(--ink-secondary)] backdrop-blur-md transition-colors duration-200 hover:border-[var(--border-teal)] hover:text-[var(--ink-primary)] sm:mt-7 lg:min-h-9"
          >
            <Flame
              className={
                streak.todayMetGoal
                  ? 'h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]'
                  : 'h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]'
              }
              aria-hidden="true"
            />
            <span aria-hidden="true" className="font-mono whitespace-nowrap tabular-nums">
              {streak.currentStreak} day{streak.currentStreak === 1 ? '' : 's'}
            </span>
            <span
              aria-hidden="true"
              className="hidden h-1 w-14 overflow-hidden rounded-full bg-[var(--border-strong)] sm:block"
            >
              <span
                className="block h-full w-full origin-left rounded-full bg-[var(--accent-teal)] transition-transform duration-300"
                style={{ transform: `scaleX(${goalPct / 100})` }}
              />
            </span>
            <span
              aria-hidden="true"
              className="font-mono whitespace-nowrap text-[var(--ink-muted)] tabular-nums"
            >
              {streak.todayMinutes}m / {streak.dailyGoalMinutes}m
            </span>
          </Link>
        ) : null}

        {/* Whisper-quiet keyboard shortcut hints on desktop (off by default, toggle in Settings) */}
        {!hideDecor && !focusMode && settings.showShortcutsOnFocus ? (
          <div
            aria-label="Keyboard shortcuts"
            className="mt-5 hidden items-center gap-4 text-[11px] text-[var(--ink-muted)] lg:flex"
          >
            <span className="inline-flex items-center gap-1.5">
              <Kbd keys="Space" />
              <span>{focusTimer.status === 'running' ? 'Pause' : 'Start'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Kbd keys="F" />
              <span>Focus Mode</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Kbd keys="M" />
              <span>Music</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Kbd keys="S" />
              <span>Settings</span>
            </span>
          </div>
        ) : null}

        {/* Explicit Focus Mode exit control */}
        {focusMode ? (
          <div className="mt-9 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => void exitFocusMode()}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Exit Focus Mode
            </button>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {isFullscreen
                ? 'Press Escape to exit fullscreen and Focus Mode'
                : fullscreenSupported
                  ? 'Press Escape to exit Focus Mode'
                  : 'Fullscreen unavailable in this browser; distraction-reduced view active'}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
