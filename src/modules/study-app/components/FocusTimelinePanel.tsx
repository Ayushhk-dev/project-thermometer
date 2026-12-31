import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Users, X } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import {
  buildDayTimeline,
  buildMonthTimeline,
  buildWeekTimeline,
  type ITimelineSegment,
  type TimelineRange,
} from '../engine/timeline';
import { formatDurationCompact } from '../engine/analytics';
import { shiftLocalDateKey, toLocalDateKey } from '../engine/streaks';
import type { IFocusSessionRecord } from '../types/domain';
import { cn } from '@/shared/utils/cn';

function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function FocusTimelinePanel({
  sessions,
  nowMs,
}: {
  sessions: IFocusSessionRecord[];
  nowMs: number;
}) {
  const todayKey = toLocalDateKey(nowMs);
  const [range, setRange] = useState<TimelineRange>('day');
  const [anchorKey, setAnchorKey] = useState<string>(todayKey);
  const [selectedSegment, setSelectedSegment] = useState<ITimelineSegment | null>(null);

  const dayData = useMemo(() => buildDayTimeline(sessions, anchorKey), [sessions, anchorKey]);
  const weekData = useMemo(() => buildWeekTimeline(sessions, anchorKey), [sessions, anchorKey]);
  const monthData = useMemo(() => buildMonthTimeline(sessions, anchorKey), [sessions, anchorKey]);

  const shiftPeriod = (dir: -1 | 1) => {
    if (range === 'day') {
      setAnchorKey((prev) => shiftLocalDateKey(prev, dir));
    } else if (range === 'week') {
      setAnchorKey((prev) => shiftLocalDateKey(prev, dir * 7));
    } else {
      const [y, m] = anchorKey.split('-').map(Number);
      const next = new Date(y ?? 2026, (m ?? 1) - 1 + dir, 1);
      setAnchorKey(
        `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`,
      );
    }
    setSelectedSegment(null);
  };

  const maxHour = Math.max(30, ...dayData.hourlyFocusMinutes);
  const maxWeek = Math.max(30, ...weekData.days.map((d) => d.focusMinutes));
  const maxMonth = Math.max(30, ...monthData.days.map((d) => d.focusMinutes));

  const headerLabel =
    range === 'day'
      ? anchorKey
      : range === 'week'
        ? `${weekData.days[0]?.dateKey ?? anchorKey} – ${weekData.days[6]?.dateKey ?? anchorKey}`
        : monthData.monthLabel;

  return (
    <div className="space-y-6">
      {/* Range & navigation toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--border-subtle)] py-4">
        <SegmentedControl
          label="Timeline range"
          size="sm"
          value={range}
          onChange={(val) => {
            if (val === 'day' || val === 'week' || val === 'month') {
              setRange(val);
              setSelectedSegment(null);
            }
          }}
        >
          <SegmentedControlItem value="day" label="Day" />
          <SegmentedControlItem value="week" label="Week" />
          <SegmentedControlItem value="month" label="Month" />
        </SegmentedControl>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftPeriod(-1)}
            aria-label="Previous period"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[110px] text-center font-mono text-xs text-[var(--ink-primary)]">
            {headerLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftPeriod(1)}
            aria-label="Next period"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAnchorKey(todayKey);
              setSelectedSegment(null);
            }}
            className="h-8 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            Today
          </button>
        </div>
      </div>

      {/* DAY VIEW */}
      {range === 'day' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-6 text-xs text-[var(--ink-muted)]">
            <span>
              Focus:{' '}
              <strong className="font-mono text-[var(--ink-primary)]">
                {formatDurationCompact(dayData.focusMinutes)}
              </strong>
            </span>
            <span>
              Breaks:{' '}
              <strong className="font-mono text-[var(--accent-break)]">
                {formatDurationCompact(dayData.breakMinutes)}
              </strong>
            </span>
            <span>
              Sessions:{' '}
              <strong className="font-mono text-[var(--ink-primary)]">
                {dayData.segments.filter((s) => !s.isBreak).length}
              </strong>
            </span>
          </div>

          {/* Hourly activity bars */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="mb-3 text-[11px] font-medium text-[var(--ink-muted)]">Hourly focus activity</p>
            <div className="grid h-24 grid-cols-12 items-end gap-1 sm:grid-cols-24">
              {dayData.hourlyFocusMinutes.map((mins, hr) => (
                <div key={hr} className="flex h-full flex-col items-center justify-end gap-1">
                  <div
                    title={`${hr}:00 — ${mins}m`}
                    style={{ height: `${mins > 0 ? Math.max(8, (mins / maxHour) * 100) : 2}%` }}
                    className={cn(
                      'w-full rounded-t-sm transition-all',
                      mins > 0 ? 'bg-[var(--accent-teal)]' : 'bg-[var(--border-subtle)]',
                    )}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[var(--ink-muted)]">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:00</span>
            </div>
          </div>

          {/* Chronological session list */}
          {dayData.segments.length === 0 ? (
            <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--ink-muted)]">
              No sessions recorded on {anchorKey}.
            </p>
          ) : (
            <div className="space-y-2">
              {dayData.segments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSelectedSegment(seg)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors',
                    selectedSegment?.id === seg.id
                      ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]',
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          seg.isBreak ? 'bg-[var(--accent-break)]' : 'bg-[var(--accent-teal)]',
                        )}
                      />
                      <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                        {seg.record.subject || seg.record.task || (seg.isBreak ? 'Break' : 'Focus session')}
                      </span>
                      {seg.record.source === 'together' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-teal)] px-1.5 py-0.5 text-[10px] text-[var(--accent-teal)]">
                          <Users className="h-2.5 w-2.5" aria-hidden="true" />
                          Together
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
                      {formatClock(seg.segmentStartMs)} – {formatClock(seg.segmentEndMs)}
                      {seg.spansMidnight ? ' (continued across midnight)' : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs font-medium text-[var(--ink-primary)] tabular-nums">
                      {formatDurationCompact(Math.round(seg.segmentDurationMs / 60_000))}
                    </p>
                    <p className="text-[10px] text-[var(--ink-muted)] capitalize">{seg.record.status}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* WEEK VIEW */}
      {range === 'week' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-6 text-xs text-[var(--ink-muted)]">
            <span>
              Weekly focus:{' '}
              <strong className="font-mono text-[var(--ink-primary)]">
                {formatDurationCompact(weekData.totalFocusMinutes)}
              </strong>
            </span>
            <span>
              Breaks:{' '}
              <strong className="font-mono text-[var(--accent-break)]">
                {formatDurationCompact(weekData.totalBreakMinutes)}
              </strong>
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            {weekData.days.map((day) => (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => {
                  setAnchorKey(day.dateKey);
                  setRange('day');
                }}
                className="flex flex-col items-center gap-1.5 rounded-lg p-2 hover:bg-[var(--accent-teal-soft)]"
              >
                <div className="flex h-24 w-full items-end justify-center">
                  <div
                    style={{
                      height: `${day.focusMinutes > 0 ? Math.max(8, (day.focusMinutes / maxWeek) * 100) : 3}%`,
                    }}
                    className={cn(
                      'w-full max-w-[28px] rounded-t-md',
                      day.focusMinutes > 0 ? 'bg-[var(--accent-teal)]' : 'bg-[var(--border-subtle)]',
                    )}
                  />
                </div>
                <span className="text-[11px] text-[var(--ink-muted)]">{day.dayLabel}</span>
                <span className="font-mono text-[10px] text-[var(--ink-primary)] tabular-nums">
                  {day.focusMinutes}m
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* MONTH VIEW */}
      {range === 'month' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-6 text-xs text-[var(--ink-muted)]">
            <span>
              Monthly focus:{' '}
              <strong className="font-mono text-[var(--ink-primary)]">
                {formatDurationCompact(monthData.totalFocusMinutes)}
              </strong>
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            {monthData.days.map((day) => {
              const intensity =
                day.focusMinutes === 0 ? 0 : Math.min(1, 0.25 + (day.focusMinutes / maxMonth) * 0.75);
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  title={`${day.dateKey}: ${day.focusMinutes}m focus (${day.sessionCount} sessions)`}
                  onClick={() => {
                    setAnchorKey(day.dateKey);
                    setRange('day');
                  }}
                  style={
                    intensity > 0
                      ? { backgroundColor: `color-mix(in srgb, var(--accent-teal) ${Math.round(intensity * 65)}%, transparent)` }
                      : undefined
                  }
                  className={cn(
                    'flex h-12 flex-col items-center justify-center rounded-lg border text-xs transition-colors',
                    day.focusMinutes > 0
                      ? 'border-[var(--border-teal)] text-[var(--ink-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]',
                  )}
                >
                  <span className="font-mono text-[11px]">{day.dayNum}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Session details drawer */}
      {selectedSegment ? (
        <div className="rounded-xl border border-[var(--border-teal)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {selectedSegment.record.subject || selectedSegment.record.task || 'Focus session'}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                {formatClock(selectedSegment.record.startedAtMs)} –{' '}
                {formatClock(selectedSegment.record.endedAtMs)} ·{' '}
                {formatDurationCompact(Math.round(selectedSegment.record.durationMs / 60_000))}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSegment(null)}
              aria-label="Close session details"
              className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-[var(--ink-muted)]">Status</dt>
              <dd className="capitalize text-[var(--ink-primary)]">{selectedSegment.record.status}</dd>
            </div>
            <div>
              <dt className="text-[var(--ink-muted)]">Mode</dt>
              <dd className="text-[var(--ink-primary)]">
                {selectedSegment.record.source === 'together' ? 'Focus Together' : 'Solo'}
              </dd>
            </div>
            {selectedSegment.record.roomName ? (
              <div>
                <dt className="text-[var(--ink-muted)]">Room</dt>
                <dd className="truncate text-[var(--ink-primary)]">{selectedSegment.record.roomName}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
