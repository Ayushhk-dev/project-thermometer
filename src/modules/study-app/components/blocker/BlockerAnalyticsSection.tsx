import { useMemo, useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import {
  BLOCKER_CATEGORY_LABELS,
  summarizeBlockerAnalytics,
  type IBlockerState,
} from '../../engine/blockerPolicy';
import { shiftLocalDateKey, toLocalDateKey } from '../../engine/streaks';

export interface IBlockerAnalyticsSectionProps {
  state: IBlockerState;
  nowMs: number;
  focusDurationMinutes: number;
  completedFocusSessions: number;
}

type AnalyticsRange = 'day' | 'week' | 'month';

function formatDuration(ms: number): string {
  const totalMin = Math.round(Math.max(0, ms) / 60_000);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function BlockerAnalyticsSection({
  state,
  nowMs,
  focusDurationMinutes,
  completedFocusSessions,
}: IBlockerAnalyticsSectionProps) {
  const [range, setRange] = useState<AnalyticsRange>('week');
  const todayKey = toLocalDateKey(nowMs);

  const dateKeys = useMemo(() => {
    const days = range === 'day' ? 1 : range === 'week' ? 7 : 30;
    const keys: string[] = [];
    for (let i = 0; i < days; i += 1) {
      keys.push(shiftLocalDateKey(todayKey, -i));
    }
    return keys;
  }, [range, todayKey]);

  const summary = useMemo(
    () =>
      summarizeBlockerAnalytics({
        state,
        dateKeys,
        focusDurationMinutes,
        completedFocusSessions,
      }),
    [completedFocusSessions, dateKeys, focusDurationMinutes, state],
  );

  const maxAppMs = Math.max(1, ...summary.perApp.map((a) => a.foregroundMs));
  const maxCatMs = Math.max(1, ...summary.byCategory.map((c) => c.foregroundMs));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-[var(--ink-primary)]">
            Screen-time analytics
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Derived strictly from local foreground measurements. No data is fabricated or uploaded.
          </p>
        </div>
        <SegmentedControl
          label="Analytics range"
          size="sm"
          value={range}
          onChange={(val) => {
            if (val === 'day' || val === 'week' || val === 'month') setRange(val);
          }}
        >
          <SegmentedControlItem value="day" label="Day" />
          <SegmentedControlItem value="week" label="Week" />
          <SegmentedControlItem value="month" label="Month" />
        </SegmentedControl>
      </div>

      {summary.incompleteMeasurements ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] px-4 py-3 text-xs text-[var(--ink-muted)]">
          Some measurements are marked incomplete because required usage permissions were unavailable during part of this period.
        </div>
      ) : null}

      {/* Primary stats row (clean numbers, tabular-nums, no decorative icons/sparks) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--ink-muted)]">Selected app time</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[var(--ink-primary)] tabular-nums">
            {formatDuration(summary.totalUsageMs)}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--ink-muted)]">Blocked attempts</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[var(--ink-primary)] tabular-nums">
            {summary.attempts}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--ink-muted)]">Overrides used</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[var(--ink-primary)] tabular-nums">
            {summary.overrides}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--ink-muted)]">Focus sessions</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[var(--ink-primary)] tabular-nums">
            {summary.completedFocusSessions}
          </p>
        </div>
      </div>

      {/* Focus-time equivalence */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <p className="text-xs font-medium text-[var(--ink-secondary)]">
          Focus-time equivalence (illustrative comparison)
        </p>
        <p className="mt-2 text-base font-medium text-[var(--ink-primary)]">
          {summary.totalUsageMs > 0
            ? summary.equivalence.label
            : 'No foreground usage recorded in this period yet'}
        </p>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Calculated using your configured {summary.equivalence.focusBlockMinutes}-minute focus duration. Not a claim that every minute could automatically be converted into focused work.
        </p>
        {summary.equivalence.equivalentBlocks > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5" aria-hidden="true">
            {Array.from({ length: Math.min(24, summary.equivalence.equivalentBlocks) }, (_, idx) => (
              <span
                key={idx}
                className="h-3 w-7 rounded-sm bg-[var(--accent-teal)] opacity-80 transition-opacity duration-200"
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Per-application bars & Category breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-2">
          <h3 className="text-xs font-medium text-[var(--ink-secondary)]">
            Usage by application
          </h3>
          {summary.perApp.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--ink-muted)]">
              No measured foreground usage yet. Keep Thermometer running with monitoring enabled to record real sessions.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {summary.perApp.map((item) => {
                const pct = Math.max(2, Math.round((item.foregroundMs / maxAppMs) * 100));
                return (
                  <div key={item.appId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-[var(--ink-primary)]">
                        {item.appName}
                      </span>
                      <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                        {formatDuration(item.foregroundMs)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-well)]">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[var(--accent-teal)] transition-[transform,opacity] duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h3 className="text-xs font-medium text-[var(--ink-secondary)]">
            Category breakdown
          </h3>
          {summary.byCategory.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--ink-muted)]">
              No category data in this range.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {summary.byCategory.map((cat) => {
                const pct = Math.max(4, Math.round((cat.foregroundMs / maxCatMs) * 100));
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--ink-secondary)]">
                        {BLOCKER_CATEGORY_LABELS[cat.category]}
                      </span>
                      <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                        {formatDuration(cat.foregroundMs)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-well)]">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[var(--ink-secondary)] opacity-60"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--ink-muted)]">
            Waiting periods completed: <span className="font-mono text-[var(--ink-primary)] tabular-nums">{summary.waitsCompleted}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
