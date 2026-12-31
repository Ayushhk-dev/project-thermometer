import { useState } from 'react';
import { Lock, Shield } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

const SAMPLE_APPS = [
  { id: 'youtube', name: 'YouTube', category: 'Video & streaming', defaultOn: true },
  { id: 'instagram', name: 'Instagram', category: 'Social media', defaultOn: true },
  { id: 'discord', name: 'Discord', category: 'Social media', defaultOn: false },
] as const;

const DELAYS = [0, 2, 5] as const;

export function DistractionBlockerVisual() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    youtube: true,
    instagram: true,
    discord: false,
  });
  const [delay, setDelay] = useState<number>(2);

  const activeCount = Object.values(enabled).filter(Boolean).length;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7">
      {/* Focus Lock status header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">Focus Lock active</p>
            <p className="font-mono text-[11px] text-[var(--ink-muted)]">
              Study profile · {activeCount} app{activeCount === 1 ? '' : 's'} guarded
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)]">
          <Lock className="h-3 w-3 text-[var(--accent-teal)]" aria-hidden="true" />
          Native app
        </span>
      </div>

      {/* Selected apps list */}
      <div className="mt-4 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/60">
        {SAMPLE_APPS.map((app) => {
          const isOn = Boolean(enabled[app.id]);
          return (
            <div key={app.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--ink-primary)]">{app.name}</p>
                <p className="truncate text-[11px] text-[var(--ink-muted)]">{app.category}</p>
              </div>
              <button
                type="button"
                aria-pressed={isOn}
                onClick={() => setEnabled((prev) => ({ ...prev, [app.id]: !prev[app.id] }))}
                className={cn(
                  'h-7 shrink-0 rounded-md border px-2.5 text-[11px] font-medium transition-colors',
                  isOn
                    ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                    : 'border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                )}
              >
                {isOn ? 'Blocked' : 'Paused'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Waiting delay selector */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/50 px-4 py-3">
        <div>
          <p className="text-xs font-medium text-[var(--ink-primary)]">Waiting delay</p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            {delay === 0
              ? 'No extra wait, still locked during active sessions'
              : `${delay}-minute pause before any override prompt`}
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
          {DELAYS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={delay === m}
              onClick={() => setDelay(m)}
              className={cn(
                'rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors',
                delay === m
                  ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
              )}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
