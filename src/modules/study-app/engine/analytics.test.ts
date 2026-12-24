import { describe, expect, it } from 'vitest';
import {
  buildDailySeries,
  buildSubjectDistribution,
  computeAnalyticsSummary,
  filterSessionHistory,
  formatDurationCompact,
} from './analytics';
import type { IFocusSessionRecord } from '../types/domain';

const NOW = new Date(2026, 11, 21, 18, 0, 0).getTime();

const SAMPLE: IFocusSessionRecord[] = [
  {
    id: 'a',
    kind: 'focus',
    subject: 'Physics',
    task: 'Magnetic effects',
    startedAtMs: new Date(2026, 11, 21, 9, 0, 0).getTime(),
    endedAtMs: new Date(2026, 11, 21, 9, 50, 0).getTime(),
    durationMs: 50 * 60_000,
    plannedDurationMs: 50 * 60_000,
    status: 'completed',
    linkedTaskId: null,
  },
  {
    id: 'b',
    kind: 'focus',
    subject: 'Math',
    task: 'Integrals',
    startedAtMs: new Date(2026, 11, 19, 14, 0, 0).getTime(),
    endedAtMs: new Date(2026, 11, 19, 14, 25, 0).getTime(),
    durationMs: 25 * 60_000,
    plannedDurationMs: 50 * 60_000,
    status: 'interrupted',
    linkedTaskId: null,
  },
  {
    id: 'c',
    kind: 'short-break',
    subject: '',
    task: '',
    startedAtMs: new Date(2026, 11, 21, 9, 50, 0).getTime(),
    endedAtMs: new Date(2026, 11, 21, 10, 0, 0).getTime(),
    durationMs: 10 * 60_000,
    plannedDurationMs: 10 * 60_000,
    status: 'completed',
    linkedTaskId: null,
  },
];

describe('analytics selectors', () => {
  it('computes accurate summary strictly from focus sessions (excludes breaks)', () => {
    const summary = computeAnalyticsSummary(SAMPLE, NOW);
    expect(summary.totalFocusMinutes).toBe(75);
    expect(summary.completedSessions).toBe(1);
    expect(summary.interruptedSessions).toBe(1);
    expect(summary.todayFocusMinutes).toBe(50);
    expect(summary.averageSessionMinutes).toBe(38);
    expect(summary.uniqueSubjects).toEqual(['Math', 'Physics']);
  });

  it('builds daily series and subject distribution accurately', () => {
    const daily = buildDailySeries(SAMPLE, 7, NOW);
    expect(daily).toHaveLength(7);
    expect(daily[6]?.minutes).toBe(50);

    const dist = buildSubjectDistribution(SAMPLE);
    expect(dist[0]?.subject).toBe('Physics');
    expect(dist[0]?.sharePercent).toBe(67);
    expect(dist[1]?.subject).toBe('Math');
    expect(dist[1]?.sharePercent).toBe(33);
  });

  it('filters history by date and subject and formats durations compactly', () => {
    expect(
      filterSessionHistory({ sessions: SAMPLE, dateFilter: 'today', subjectFilter: 'all', nowMs: NOW }),
    ).toHaveLength(1);
    expect(
      filterSessionHistory({ sessions: SAMPLE, dateFilter: 'all', subjectFilter: 'Math', nowMs: NOW }),
    ).toHaveLength(1);
    expect(formatDurationCompact(125)).toBe('2h 5m');
    expect(formatDurationCompact(60)).toBe('1h');
    expect(formatDurationCompact(25)).toBe('25m');
  });
});
