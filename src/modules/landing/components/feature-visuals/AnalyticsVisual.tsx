import { useState } from 'react';
import {
  SAMPLE_ANALYTICS_SUBJECTS,
  SAMPLE_DAILY_SERIES,
  SAMPLE_MONTHLY_SERIES,
  SAMPLE_WEEKLY_SERIES,
} from '@/modules/landing/data';
import { cn } from '@/shared/utils/cn';

type ChartRange = 'daily' | 'weekly' | 'monthly';

function formatCompact(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}

export function AnalyticsVisual() {
  const [range, setRange] = useState<ChartRange>('daily');

  const series =
    range === 'daily'
      ? SAMPLE_DAILY_SERIES
      : range === 'weekly'
        ? SAMPLE_WEEKLY_SERIES
        : SAMPLE_MONTHLY_SERIES;
  const maxMinutes = Math.max(...series.map((p) => p.minutes), 60);

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
      {/* Real 4-KPI strip */}
      <div className="grid grid-cols-2 gap-6 border-b border-[var(--border-subtle)] pb-6 sm:grid-cols-4">
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Total focus time</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            21h
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Completed sessions</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            25
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Today</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            3h 55m
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Current streak</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            6d
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">Best 12d · Goal 120m</p>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {range === 'daily'
                  ? 'Last 7 days'
                  : range === 'weekly'
                    ? 'Last 6 weeks'
                    : 'Last 6 months'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Representative sample figures — breaks excluded
              </p>
            </div>
            <div
              role="group"
              aria-label="Sample analytics range"
              className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] p-1"
            >
              {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={range === r}
                  onClick={() => setRange(r)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors',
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

          <div className="relative flex gap-3 sm:gap-4">
            <div
              aria-hidden="true"
              className="hidden h-44 flex-col justify-between pb-7 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums sm:flex"
            >
              <span>{formatCompact(maxMinutes)}</span>
              <span>{formatCompact(maxMinutes / 2)}</span>
              <span>0m</span>
            </div>

            <div className="relative flex-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-4 bottom-7 flex flex-col justify-between"
              >
                <span className="border-b border-dashed border-[var(--border-subtle)]" />
                <span className="border-b border-dashed border-[var(--border-subtle)]" />
                <span className="border-b border-[var(--border-strong)]" />
              </div>

              <div className="relative z-10 grid h-44 grid-cols-7 items-end gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))` }}>
                {series.map((item) => {
                  const pct = Math.max(6, Math.round((item.minutes / maxMinutes) * 100));
                  return (
                    <div
                      key={item.label}
                      className="flex h-full flex-col items-center justify-end gap-2"
                    >
                      <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                        {formatCompact(item.minutes)}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center" aria-hidden="true">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full max-w-[44px] rounded-t-md bg-[var(--accent-teal)] opacity-85 transition-[height] duration-300"
                        />
                      </div>
                      <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                        {item.label}
                      </span>
                      <span className="sr-only">{item.sessions} sessions</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* By subject horizontal distribution matching real AnalyticsView */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-5 lg:col-span-4">
          <p className="mb-4 text-sm font-medium text-[var(--ink-primary)]">By subject</p>
          <ul className="space-y-4">
            {SAMPLE_ANALYTICS_SUBJECTS.map((slice) => (
              <li key={slice.subject}>
                <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[var(--ink-primary)]">
                    {slice.subject}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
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
    </div>
  );
}
