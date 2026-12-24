import { useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { MiniDashboardNav } from './feature-visuals/MiniDashboardNav';

const MODES = [
  { id: 'focus', label: 'Focus', minutes: 50, seconds: '42:18', progress: 2538 / 3000, status: 'Focusing' },
  { id: 'short', label: 'Short break', minutes: 10, seconds: '08:40', progress: 520 / 600, status: 'Short break' },
  { id: 'long', label: 'Long break', minutes: 20, seconds: '17:05', progress: 1025 / 1200, status: 'Long break' },
] as const;

type PreviewModeId = (typeof MODES)[number]['id'];

export function FocusPreview() {
  const [modeId, setModeId] = useState<PreviewModeId>('focus');
  const [isRunning, setIsRunning] = useState(true);

  const active = MODES.find((m) => m.id === modeId) ?? MODES[0];
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - active.progress);
  const isBreak = active.id !== 'focus';

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center">
        <p className="text-[11px] font-medium text-[var(--ink-muted)]">Tuesday, December 22</p>
        <p className="mt-0.5 text-lg font-medium tracking-[-0.02em] text-[var(--ink-primary)] sm:text-xl">
          Good afternoon
        </p>

        {/* Session subject/task pill matching real SessionLabelEditor */}
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-well)]/80 px-3.5 py-1 text-[11px]">
          <span className="font-semibold tracking-[0.06em] text-[var(--accent-teal)] uppercase">
            Physics
          </span>
          <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
          <span className="text-[var(--ink-secondary)]">Magnetic effects</span>
        </div>

        {/* Centered TimerDial ring */}
        <div className="relative mt-4 flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
          <svg viewBox="0 0 156 156" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="78"
              cy="78"
              r={radius - 5}
              fill="rgba(8, 16, 19, 0.45)"
            />
            <circle
              cx="78"
              cy="78"
              r={radius}
              fill="none"
              stroke="rgba(212, 234, 236, 0.10)"
              strokeWidth="4"
            />
            <circle
              cx="78"
              cy="78"
              r={radius}
              fill="none"
              stroke={isBreak ? '#94b8c7' : 'var(--accent-teal)'}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              className="transition-[stroke-dashoffset,stroke] duration-700 ease-[var(--ease-calm)]"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-3xl font-medium tracking-[-0.04em] text-[var(--ink-primary)] tabular-nums sm:text-4xl">
              {active.seconds}
            </span>
            <span className="mt-1 text-[11px] font-medium text-[var(--ink-secondary)]">
              {isRunning ? active.status : 'Paused'}
            </span>
          </div>
        </div>

        {/* Pomodoro cycle indicator dots matching FocusView */}
        <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-4 rounded-full bg-[var(--accent-teal)]" />
          <span className="h-1.5 w-4 rounded-full bg-[var(--accent-teal)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Essential mode & timer controls */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <div
            role="group"
            aria-label="Preview session mode"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] p-1"
          >
            {MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setModeId(mode.id)}
                aria-pressed={modeId === mode.id}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-200',
                  modeId === mode.id
                    ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsRunning((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--ink-primary)] px-3.5 text-xs font-semibold text-[var(--ink-control-dark)] transition-[background-color,transform] duration-200 hover:bg-white active:scale-[0.98]"
          >
            {isRunning ? (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                Pause preview
              </>
            ) : (
              <>
                <Play className="h-3 w-3" aria-hidden="true" />
                Resume preview
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setModeId('focus');
              setIsRunning(false);
            }}
            aria-label="Reset preview timer state"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Compact icon-only split bottom dock mirroring real /app navigation */}
      <MiniDashboardNav active={isBreak ? 'break' : 'focus'} className="border-t border-[var(--border-subtle)] pt-3" />
    </div>
  );
}
