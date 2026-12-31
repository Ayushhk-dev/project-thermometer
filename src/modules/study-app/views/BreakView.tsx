import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { useStudyStore } from '../hooks/useStudyStore';
import { formatCountdown, getRemainingMs, getTimerProgress } from '../engine/timer';
import {
  BREAK_ACTIVITIES,
  loadSmartBreakState,
} from '../engine/smartBreak';
import { getThemeDefinition } from '../themes/themes';
import { TimerDial } from '../components/TimerDial';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

export function BreakView() {
  const navigate = useNavigate();
  const {
    nowMs,
    breakTimer,
    focusTimer,
    settings,
    audio,
    startBreak,
    pauseBreak,
    resumeBreak,
    resetBreak,
    setBreakKind,
    selectNoiseChannel,
    toggleAudioMute,
    prepareBreakFromFocus,
  } = useStudyStore();

  // Pause a running focus timer even if the user reached /app/break directly by URL.
  useEffect(() => {
    prepareBreakFromFocus();
  }, [prepareBreakFromFocus]);

  const theme = getThemeDefinition(settings.themeId);
  const [smartBreak, setSmartBreak] = useState(() => loadSmartBreakState());
  const [activityIdx, setActivityIdx] = useState(smartBreak.activityIndex);
  useEffect(() => {
    const syncSmartBreak = () => setSmartBreak(loadSmartBreakState());
    syncSmartBreak();
    window.addEventListener('focus', syncSmartBreak);
    return () => window.removeEventListener('focus', syncSmartBreak);
  }, []);
  const suggestedActivity = BREAK_ACTIVITIES[activityIdx % BREAK_ACTIVITIES.length]!;
  const remainingMs = getRemainingMs(breakTimer, nowMs);
  const progress = getTimerProgress(breakTimer, nowMs);
  const focusRemaining = getRemainingMs(focusTimer, nowMs);

  const statusLabel =
    breakTimer.status === 'running'
      ? breakTimer.kind === 'long-break'
        ? 'Long break'
        : 'Short break'
      : breakTimer.status === 'paused'
        ? 'Break paused'
        : breakTimer.status === 'completed'
          ? 'Break complete'
          : 'Rest when ready';

  const hasUnfinishedFocus =
    focusTimer.status === 'paused' ||
    focusTimer.status === 'running' ||
    focusTimer.status === 'interrupted';

  const focusSummaryHeading =
    focusTimer.status === 'running'
      ? 'Focus timer still running'
      : focusTimer.status === 'paused'
        ? 'Paused focus session'
        : focusTimer.status === 'interrupted'
          ? 'Interrupted focus session'
          : 'Next focus session';

  return (
    <div className="flex min-h-full w-full flex-col items-center justify-center px-5 pt-14 pb-24 sm:py-16 lg:py-10">
      <h1 className="sr-only">Break timer</h1>
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        {/* Short / Long break selector (Astryx SegmentedControl) */}
        <div className="mb-6">
          <SegmentedControl
            label="Break duration type"
            value={breakTimer.kind === 'long-break' ? 'long-break' : 'short-break'}
            isDisabled={breakTimer.status === 'running'}
            disabledMessage="Pause or reset to switch break length."
            size="sm"
            onChange={(value) => {
              if (value === 'short-break' || value === 'long-break') {
                setBreakKind(value);
              }
            }}
          >
            <SegmentedControlItem
              value="short-break"
              label={`Short ${settings.shortBreakDurationMinutes}m`}
            />
            <SegmentedControlItem
              value="long-break"
              label={`Long ${settings.longBreakDurationMinutes}m`}
            />
          </SegmentedControl>
        </div>

        <TimerDial
          remainingMs={remainingMs}
          progress={progress}
          statusLabel={statusLabel}
          tone="break"
          variant={theme.dialVariant}
        />

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          {breakTimer.status === 'idle' || breakTimer.status === 'completed' ? (
            <button
              type="button"
              onClick={() => startBreak()}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'min-w-[148px]' })}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Start break
            </button>
          ) : null}

          {breakTimer.status === 'running' ? (
            <button
              type="button"
              onClick={pauseBreak}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'min-w-[148px]' })}
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pause
            </button>
          ) : null}

          {breakTimer.status === 'paused' ? (
            <button
              type="button"
              onClick={resumeBreak}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'min-w-[148px]' })}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Resume break
            </button>
          ) : null}

          {breakTimer.status !== 'idle' ? (
            <button
              type="button"
              onClick={() => resetBreak()}
              className={buttonClasses({ variant: 'secondary', size: 'lg', className: 'px-4' })}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => navigate('/app')}
            className={buttonClasses({ variant: 'secondary', size: 'lg' })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {hasUnfinishedFocus ? 'Resume focus' : 'Back to focus'}
          </button>
        </div>

        {/* Clean preserved focus session summary */}
        <div
          style={{ backdropFilter: 'blur(var(--surface-blur))' }}
          className="mt-8 w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-3 text-left"
        >
          <p className="text-[11px] font-medium text-[var(--ink-muted)]">{focusSummaryHeading}</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
              {focusTimer.label.subject || focusTimer.label.task
                ? `${focusTimer.label.subject}${focusTimer.label.subject && focusTimer.label.task ? ' · ' : ''}${focusTimer.label.task}`
                : 'Focus'}
            </span>
            <span className="shrink-0 font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
              {formatCountdown(focusRemaining)}
            </span>
          </div>
        </div>

        {/* Optional guided break activity (no medical claims, click to cycle) */}
        {smartBreak.settings.showGuidedActivities ? (
          <button
            type="button"
            onClick={() => setActivityIdx((i) => (i + 1) % BREAK_ACTIVITIES.length)}
            className="mt-3 w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]/70 px-4 py-2.5 text-left transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--accent-break)]">
                {suggestedActivity.label}
              </span>
              <span className="text-[10px] text-[var(--ink-muted)]">Tap for next</span>
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
              {suggestedActivity.description}
            </p>
          </button>
        ) : null}

        {/* Compact inline ambient sound bar */}
        <div
          role="group"
          aria-label="Ambient noise controls"
          className="mt-4 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            onClick={() => selectNoiseChannel('brown')}
            aria-pressed={audio.channel === 'brown'}
            className={cn(
              'min-h-11 rounded-lg border px-3 text-xs font-medium transition-colors lg:min-h-9',
              audio.channel === 'brown'
                ? 'border-[var(--border-break)] bg-[var(--accent-break-soft)] text-[var(--ink-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
            )}
          >
            Brown noise
          </button>
          <button
            type="button"
            onClick={() => selectNoiseChannel('white')}
            aria-pressed={audio.channel === 'white'}
            className={cn(
              'min-h-11 rounded-lg border px-3 text-xs font-medium transition-colors lg:min-h-9',
              audio.channel === 'white'
                ? 'border-[var(--border-break)] bg-[var(--accent-break-soft)] text-[var(--ink-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
            )}
          >
            White noise
          </button>
          {audio.channel !== null ? (
            <button
              type="button"
              onClick={toggleAudioMute}
              aria-label={audio.muted ? 'Unmute ambient audio' : 'Mute ambient audio'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] lg:h-9 lg:w-9"
            >
              {audio.muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[var(--accent-break)]" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
