import { useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { MiniDashboardNav } from './MiniDashboardNav';

const PRESETS = [
  { id: 'classic', label: '25 / 5', readout: '25:00', status: 'Ready', ratio: 0.72 },
  { id: 'deep', label: '50 / 10', readout: '50:00', status: 'Focusing', ratio: 0.56 },
  { id: 'custom', label: '75 / 15', readout: '75:00', status: 'Deep block', ratio: 0.34 },
] as const;

export function FocusTimerVisual() {
  const [presetId, setPresetId] = useState<(typeof PRESETS)[number]['id']>('deep');
  const [paused, setPaused] = useState(false);

  const preset = PRESETS.find((item) => item.id === presetId) ?? PRESETS[1];
  const r = 74;
  const c = 2 * Math.PI * r;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--ink-muted)]">
          Good morning · Tuesday, Dec 22
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)]">
          <Maximize2 className="h-3 w-3 text-[var(--accent-teal)]" aria-hidden="true" />
          Focus Mode
        </span>
      </div>

      <div className="mt-6 flex flex-col items-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-well)]/80 px-3 py-1 text-[11px]">
          <span className="font-semibold tracking-[0.06em] text-[var(--accent-teal)] uppercase">
            Physics
          </span>
          <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
          <span className="text-[var(--ink-secondary)]">Magnetic effects</span>
        </div>

        <div className="relative flex h-48 w-48 items-center justify-center sm:h-52 sm:w-52">
          <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="90" cy="90" r={r - 6} fill="rgba(8, 16, 19, 0.42)" />
            <circle
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke="rgba(212,234,236,0.08)"
              strokeWidth="4.5"
            />
            <circle
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke="var(--accent-teal)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - preset.ratio)}
              className="transition-[stroke-dashoffset] duration-700 ease-[var(--ease-calm)]"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-4xl font-medium tracking-[-0.04em] text-[var(--ink-primary)] tabular-nums">
              {preset.readout}
            </span>
            <span className="mt-1.5 text-xs text-[var(--ink-muted)]">
              {paused ? 'Paused' : preset.status}
            </span>
          </div>
        </div>

        {/* Pomodoro cycle indicator dots matching real FocusView */}
        <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-4 rounded-full bg-[var(--accent-teal)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
        <div
          role="group"
          aria-label="Timer preset intervals"
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] p-1"
        >
          {PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPresetId(item.id)}
              aria-pressed={presetId === item.id}
              className={cn(
                'rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors duration-200',
                presetId === item.id
                  ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume sample timer' : 'Pause sample timer'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ink-primary)] text-[var(--ink-control-dark)] transition-[background-color,transform] duration-200 hover:bg-white active:scale-[0.98]"
          >
            {paused ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setPresetId('deep');
              setPaused(false);
            }}
            aria-label="Reset sample timer preset"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <MiniDashboardNav active="focus" className="mt-3" />
    </div>
  );
}
