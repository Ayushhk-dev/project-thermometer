import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Pencil, Trash2, X } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { useStudyStore } from '../hooks/useStudyStore';
import { FocusTimelinePanel } from '../components/FocusTimelinePanel';
import { toLocalDateKey } from '../engine/streaks';
import {
  DEFAULT_SESSION_LABEL,
  buildDailySeries,
  buildMonthlySeries,
  buildSubjectDistribution,
  buildWeeklySeries,
  computeAnalyticsSummary,
  filterSessionHistory,
  formatDurationCompact,
  type HistoryDateFilter,
} from '../engine/analytics';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import {
  computeBreakAnalyticsSummary,
  loadSmartBreakState,
} from '../engine/smartBreak';
import { summarizeSessionsByWorkspace } from '../engine/workspace';

type ChartRange = 'daily' | 'weekly' | 'monthly';

function formatClock(timestampMs: number): string {
  const date = new Date(timestampMs);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDayShort(timestampMs: number): string {
  const date = new Date(timestampMs);
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function AnalyticsView() {
  const { sessions, nowMs, streak, removeSession, updateSessionLabel } = useStudyStore();
  const [chartRange, setChartRange] = useState<ChartRange>('daily');
  const [showTimeline, setShowTimeline] = useState(false);
  const [dateFilter, setDateFilter] = useState<HistoryDateFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editTask, setEditTask] = useState('');

  const summary = useMemo(() => computeAnalyticsSummary(sessions, nowMs), [sessions, nowMs]);
  const breakSummary = useMemo(
    () => computeBreakAnalyticsSummary(loadSmartBreakState().stats),
    // Recompute when session history changes so Smart Break metrics stay fresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions.length],
  );
  const workspaceSummary = useMemo(() => summarizeSessionsByWorkspace(sessions), [sessions]);
  const subjects = useMemo(() => buildSubjectDistribution(sessions), [sessions]);

  useEffect(() => {
    if (subjectFilter !== 'all' && !summary.uniqueSubjects.includes(subjectFilter)) {
      setSubjectFilter('all');
    }
  }, [subjectFilter, summary.uniqueSubjects]);

  const series = useMemo(() => {
    if (chartRange === 'daily') return buildDailySeries(sessions, 7, nowMs);
    if (chartRange === 'weekly') return buildWeeklySeries(sessions, 8, nowMs);
    return buildMonthlySeries(sessions, 6, nowMs);
  }, [chartRange, nowMs, sessions]);

  const history = useMemo(
    () =>
      filterSessionHistory({
        sessions,
        dateFilter,
        subjectFilter,
        nowMs,
      }),
    [dateFilter, nowMs, sessions, subjectFilter],
  );

  const maxMinutes = Math.max(30, ...series.map((p) => p.minutes));
  const hasAnyFocus = summary.completedSessions + summary.interruptedSessions > 0;
  const periodHasData = series.some((p) => p.minutes > 0 || p.sessions > 0);
  const activePoint = series.find((p) => p.key === hoveredKey) ?? null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col px-5 pt-8 pb-28 lg:pt-10 lg:pb-24">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
            {showTimeline ? 'Focus Timeline' : 'Analytics'}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            {showTimeline
              ? 'Chronological day, week, and month view of your locally recorded sessions.'
              : 'Calculated solely from your locally recorded focus sessions. Breaks are excluded.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTimeline((v) => !v)}
          title={showTimeline ? 'Back to Analytics' : 'Focus Timeline'}
          aria-label={showTimeline ? 'Back to Analytics' : 'Open Focus Timeline'}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          {showTimeline ? (
            <>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Analytics
            </>
          ) : (
            <>
              Focus Timeline
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </header>

      {showTimeline ? (
        <FocusTimelinePanel sessions={sessions} nowMs={nowMs} />
      ) : (
        <>

      {/* Top KPI strip (numbers only, hairline-separated — no card spam) */}
      <section
        aria-label="Focus summary"
        className="mb-10 grid grid-cols-2 gap-6 border-y border-[var(--border-subtle)] py-6 sm:grid-cols-4"
      >
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Total focus time</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            {formatDurationCompact(summary.totalFocusMinutes)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Completed sessions</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            {summary.completedSessions}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Today</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            {formatDurationCompact(summary.todayFocusMinutes)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--ink-muted)]">Current streak</p>
          <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            {streak.currentStreak}d
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
            Best {streak.longestStreak}d · Goal {streak.dailyGoalMinutes}m
          </p>
        </div>
      </section>

      {/* Compact Smart Break analytics strip */}
      <section
        aria-label="Break analytics"
        className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 text-xs"
      >
        <p className="font-medium text-[var(--ink-secondary)]">Break analytics</p>
        <div className="flex flex-wrap gap-5 font-mono text-[var(--ink-muted)] tabular-nums">
          <span>{breakSummary.completedMicrobreaks} micro</span>
          <span>{breakSummary.completedLongBreaks} long</span>
          <span>{breakSummary.skippedBreaks} skipped</span>
          <span>{breakSummary.snoozedReminders} snoozed</span>
          <span>{breakSummary.totalBreakMinutes}m total</span>
        </div>
      </section>

      {workspaceSummary.length > 0 ? (
        <section
          aria-label="Workspace analytics"
          className="mb-10 space-y-2 border-b border-[var(--border-subtle)] pb-5 text-xs"
        >
          <p className="font-medium text-[var(--ink-secondary)]">By workspace</p>
          <div className="flex flex-wrap gap-4 font-mono text-[var(--ink-muted)] tabular-nums">
            {workspaceSummary.map((ws) => (
              <span key={ws.workspaceId}>
                {ws.workspaceName}: {formatDurationCompact(ws.focusMinutes)} ({ws.completedSessions} done)
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {!hasAnyFocus ? (
        <section
          style={{ backdropFilter: 'blur(var(--surface-blur))' }}
          className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-6 py-16 text-center"
        >
          <h2 className="text-lg font-medium text-[var(--ink-primary)]">No focus sessions yet</h2>
          <p className="mt-2 max-w-sm text-sm text-[var(--ink-secondary)]">
            Complete or save your first session on the Focus screen to see real daily, weekly, and subject trends here.
          </p>
          <Link
            to="/app"
            className={buttonClasses({ variant: 'primary', size: 'md', className: 'mt-6' })}
          >
            Start a focus session
          </Link>
        </section>
      ) : (
        <div className="space-y-10">
          {/* Primary chart + Subject distribution */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <section
              aria-label="Focus trends chart"
              style={{ backdropFilter: 'blur(var(--surface-blur))' }}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 sm:p-6 lg:col-span-8"
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-medium text-[var(--ink-primary)]">
                    {chartRange === 'daily'
                      ? 'Last 7 days'
                      : chartRange === 'weekly'
                        ? 'Last 8 weeks'
                        : 'Last 6 months'}
                  </h2>
                  <p className="mt-0.5 min-h-[18px] text-xs text-[var(--ink-muted)]">
                    {activePoint
                      ? `${activePoint.label}: ${formatDurationCompact(activePoint.minutes)} (${activePoint.sessions} session${activePoint.sessions === 1 ? '' : 's'})`
                      : periodHasData
                        ? 'Hover, focus, or tap a bar to inspect its total'
                        : 'No focus sessions recorded in this period.'}
                  </p>
                </div>

                <SegmentedControl
                  label="Trend range"
                  value={chartRange}
                  size="sm"
                  onChange={(value) => {
                    if (value === 'daily' || value === 'weekly' || value === 'monthly') {
                      setChartRange(value);
                    }
                  }}
                >
                  <SegmentedControlItem value="daily" label="Daily" />
                  <SegmentedControlItem value="weekly" label="Weekly" />
                  <SegmentedControlItem value="monthly" label="Monthly" />
                </SegmentedControl>
              </div>

              <div className="relative flex gap-3">
                <div
                  aria-hidden="true"
                  className="hidden h-44 flex-col justify-between pb-6 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums sm:flex"
                >
                  <span>{formatDurationCompact(maxMinutes)}</span>
                  <span>{formatDurationCompact(maxMinutes / 2)}</span>
                  <span>0m</span>
                </div>

                <div className="relative flex-1 overflow-x-auto pb-1">
                  <div className="relative min-w-[330px] sm:min-w-0">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between"
                  >
                    <span className="border-b border-dashed border-[var(--border-subtle)]" />
                    <span className="border-b border-dashed border-[var(--border-subtle)]" />
                    <span className="border-b border-[var(--border-strong)]" />
                  </div>

                  <div className="relative z-10 flex h-44 items-end justify-between gap-1.5 sm:gap-2">
                    {series.map((point) => {
                      const pct = point.minutes > 0 ? Math.max(4, Math.round((point.minutes / maxMinutes) * 100)) : 0;
                      const isActive = hoveredKey === point.key;
                      return (
                        <button
                          key={point.key}
                          type="button"
                          onMouseEnter={() => setHoveredKey(point.key)}
                          onMouseLeave={() => setHoveredKey(null)}
                          onFocus={() => setHoveredKey(point.key)}
                          onBlur={() => setHoveredKey(null)}
                          onClick={() => setHoveredKey(point.key)}
                          aria-label={`${point.label}: ${formatDurationCompact(point.minutes)}, ${point.sessions} sessions`}
                          className="group flex h-full min-w-[34px] flex-1 flex-col items-center justify-end gap-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                        >
                          <div className="flex w-full flex-1 items-end justify-center pb-0.5">
                            <span
                              style={{ height: `${pct}%` }}
                              className={cn(
                                'w-full max-w-[40px] rounded-t-md transition-colors duration-200',
                                point.minutes === 0
                                  ? 'h-0'
                                  : isActive
                                    ? 'bg-[var(--accent-teal-hover)]'
                                    : 'bg-[var(--accent-teal)] opacity-80 group-hover:opacity-100',
                              )}
                            />
                          </div>
                          <span className="font-mono text-[9px] whitespace-nowrap text-[var(--ink-muted)] sm:text-[10px]">
                            {point.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Subject distribution */}
            <section
              aria-label="Subject focus distribution"
              style={{ backdropFilter: 'blur(var(--surface-blur))' }}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 sm:p-6 lg:col-span-4"
            >
              <h2 className="mb-5 text-sm font-medium text-[var(--ink-primary)]">By subject</h2>
              <ul className="space-y-4">
                {subjects.map((slice) => (
                  <li key={slice.subject}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[var(--ink-primary)]">
                        {slice.subject}
                      </span>
                      <span className="shrink-0 font-mono text-[var(--ink-muted)] tabular-nums">
                        {formatDurationCompact(slice.minutes)} · {slice.sharePercent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-well)]">
                      <div
                        style={{
                          width: `${slice.sharePercent > 0 ? Math.max(4, slice.sharePercent) : 0}%`,
                        }}
                        className="h-full rounded-full bg-[var(--accent-teal)]"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Filterable session history */}
          <section aria-label="Recent session history">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-medium text-[var(--ink-primary)]">Session history</h2>
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="history-date-filter">
                  Filter history by date
                </label>
                <select
                  id="history-date-filter"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value as HistoryDateFilter)}
                  className="h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--ink-primary)] lg:h-9"
                >
                  <option value="all">All dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>

                <label className="sr-only" htmlFor="history-subject-filter">
                  Filter history by subject
                </label>
                <select
                  id="history-subject-filter"
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--ink-primary)] lg:h-9"
                >
                  <option value="all">All subjects</option>
                  {summary.uniqueSubjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {history.length === 0 ? (
              <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-8 text-center text-sm text-[var(--ink-muted)]">
                No sessions match the current filters.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--ink-muted)]">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Subject</th>
                      <th scope="col" className="px-4 py-3 font-medium">Task</th>
                      <th scope="col" className="px-4 py-3 font-medium">Start</th>
                      <th scope="col" className="px-4 py-3 font-medium">End</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Duration</th>
                      <th scope="col" className="px-4 py-3 font-medium">Status</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {history.map((session) => {
                      const isEditing = editingSessionId === session.id;
                      const displaySubject = session.subject.trim() || DEFAULT_SESSION_LABEL;
                      return (
                        <tr key={session.id}>
                          <td className="px-4 py-3 font-medium text-[var(--ink-primary)]">
                            {isEditing ? (
                              <input
                                type="text"
                                aria-label="Edit session subject"
                                value={editSubject}
                                onChange={(e) => setEditSubject(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    updateSessionLabel(session.id, editSubject, editTask);
                                    setEditingSessionId(null);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setEditingSessionId(null);
                                  }
                                }}
                                placeholder={DEFAULT_SESSION_LABEL}
                                className="h-8 w-full min-w-[110px] rounded-md border border-[var(--border-strong)] bg-[var(--bg-well)] px-2 text-xs text-[var(--ink-primary)]"
                              />
                            ) : (
                              displaySubject
                            )}
                          </td>
                          <td className="px-4 py-3 text-[var(--ink-secondary)]">
                            {isEditing ? (
                              <input
                                type="text"
                                aria-label="Edit session task"
                                value={editTask}
                                onChange={(e) => setEditTask(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    updateSessionLabel(session.id, editSubject, editTask);
                                    setEditingSessionId(null);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setEditingSessionId(null);
                                  }
                                }}
                                placeholder="Task (optional)"
                                className="h-8 w-full min-w-[110px] rounded-md border border-[var(--border-strong)] bg-[var(--bg-well)] px-2 text-xs text-[var(--ink-primary)]"
                              />
                            ) : (
                              session.task || '—'
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                            {formatDayShort(session.startedAtMs)} · {formatClock(session.startedAtMs)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                            {toLocalDateKey(session.endedAtMs) !== toLocalDateKey(session.startedAtMs)
                              ? `${formatDayShort(session.endedAtMs)} · ${formatClock(session.endedAtMs)}`
                              : formatClock(session.endedAtMs)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-[var(--ink-primary)] tabular-nums">
                            {formatDurationCompact(session.durationMs / 60_000)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize',
                                session.status === 'completed'
                                  ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--ink-muted)]',
                              )}
                            >
                              {session.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    aria-label="Save session label"
                                    onClick={() => {
                                      updateSessionLabel(session.id, editSubject, editTask);
                                      setEditingSessionId(null);
                                    }}
                                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)] lg:h-8 lg:w-8"
                                  >
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Cancel editing session label"
                                    onClick={() => setEditingSessionId(null)}
                                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] lg:h-8 lg:w-8"
                                  >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSessionId(session.id);
                                      setEditSubject(session.subject);
                                      setEditTask(session.task);
                                    }}
                                    aria-label={`Rename session ${displaySubject} on ${formatDayShort(session.startedAtMs)}`}
                                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:h-8 lg:w-8"
                                  >
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeSession(session.id)}
                                    aria-label={`Delete session ${displaySubject} on ${formatDayShort(session.startedAtMs)}`}
                                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] lg:h-8 lg:w-8"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
        </>
      )}
    </div>
  );
}
