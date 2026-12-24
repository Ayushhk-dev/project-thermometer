import { useState } from 'react';
import {
  SAMPLE_ANALYTICS_SUBJECTS,
  SAMPLE_DAILY_SERIES,
  SAMPLE_MONTHLY_SERIES,
  SAMPLE_WEEKLY_SERIES,
} from '@/modules/landing/data';
import { cn } from '@/shared/utils/cn';
import { MiniDashboardNav } from './feature-visuals/MiniDashboardNav';

type Range = 'daily' | 'weekly' | 'monthly';

function formatCompact(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}

export function AnalyticsPreview() {
  const [range, setRange] = useState<Range>('daily');

  const series =
    range === 'daily'
      ? SAMPLE_DAILY_SERIES
      : range === 'weekly'
        ? SAMPLE_WEEKLY_SERIES
        : SAMPLE_MONTHLY_SERIES;
  const maxMinutes = Math.max(...series.map((p) => p.minutes), 60);

  return (
    <div className="space-y-5">
      {/* Hairline-separated 4-KPI strip mirroring real AnalyticsView */}
      <div className="grid grid-cols-2 gap-4 border-y border-[var(--border-subtle)] py-4 sm:grid-cols-4">
        <div>
          <p className="text-[11px] text-[var(--ink-muted)]">Total focus time</p>
          <p className="mt-1 font-mono text-xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums">
            21h
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--ink-muted)]">Completed sessions</p>
          <p className="mt-1 font-mono text-xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums">
            25
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--ink-muted)]">Today</p>
          <p className="mt-1 font-mono text-xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums">
            3h 55m
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--ink-muted)]">Current streak</p>
          <p className="mt-1 font-mono text-xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums">
            6d
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* Bar chart matching AnalyticsView */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-4 md:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--ink-primary)]">
              {range === 'daily' ? 'Last 7 days' : range === 'weekly' ? 'Last 6 weeks' : 'Last 6 months'}
            </p>
            <div
              role="group"
              aria-label="Preview analytics range"
              className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
            >
              {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={range === r}
                  onClick={() => setRange(r)}
                  className={cn(
                    'rounded px-2 py-0.5 text-[10px] font-medium capitalize transition-colors',
                    range === r
                      ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between"
            >
              <span className="border-b border-dashed border-[var(--border-subtle)]" />
              <span className="border-b border-dashed border-[var(--border-subtle)]" />
              <span className="border-b border-[var(--border-strong)]" />
            </div>

            <div className="relative z-10 flex h-32 items-end justify-between gap-2">
              {series.map((bar) => {
                const heightPct = Math.max(6, Math.round((bar.minutes / maxMinutes) * 100));
                return (
                  <div
                    key={bar.label}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <div className="flex w-full flex-1 items-end justify-center" aria-hidden="true">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[32px] rounded-t-md bg-[var(--accent-teal)] opacity-85 transition-[height] duration-300"
                      />
                    </div>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                      {bar.label}
                    </span>
                    <span className="sr-only">
                      {formatCompact(bar.minutes)} across {bar.sessions} sessions
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* By subject breakdown matching AnalyticsView */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-4 md:col-span-4">
          <p className="mb-3.5 text-xs font-medium text-[var(--ink-primary)]">By subject</p>
          <ul className="space-y-3">
            {SAMPLE_ANALYTICS_SUBJECTS.map((slice) => (
              <li key={slice.subject}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-[11px]">
                  <span className="truncate font-medium text-[var(--ink-primary)]">
                    {slice.subject}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                    {formatCompact(slice.minutes)} · {slice.sharePercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  <div
                    style={{ width: `${slice.sharePercent}%` }}
                    className="h-full rounded-full bg-[var(--accent-teal)]"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <MiniDashboardNav active="analytics" className="border-t border-[var(--border-subtle)] pt-3" />
    </div>
  );
}
