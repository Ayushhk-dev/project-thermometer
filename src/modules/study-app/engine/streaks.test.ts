import { describe, expect, it } from 'vitest';
import { calculateStreak, toLocalDateKey } from './streaks';
import type { IFocusSessionRecord } from '../types/domain';

function makeSession(params: {
  id: string;
  year: number;
  month: number;
  day: number;
  hour?: number;
  minutes: number;
  kind?: 'focus' | 'short-break' | 'long-break';
}): IFocusSessionRecord {
  const start = new Date(params.year, params.month - 1, params.day, params.hour ?? 10, 0, 0).getTime();
  return {
    id: params.id,
    kind: params.kind ?? 'focus',
    subject: 'Physics',
    task: 'Study',
    startedAtMs: start,
    endedAtMs: start + params.minutes * 60_000,
    durationMs: params.minutes * 60_000,
    plannedDurationMs: params.minutes * 60_000,
    status: 'completed',
    linkedTaskId: null,
  };
}

describe('local-timezone streak calculation', () => {
  it('returns 0 streak when there are no focus sessions', () => {
    const now = new Date(2026, 11, 21, 14, 0, 0).getTime();
    const res = calculateStreak([], 60, now);
    expect(res.currentStreak).toBe(0);
    expect(res.longestStreak).toBe(0);
    expect(res.todayMinutes).toBe(0);
    expect(res.todayMetGoal).toBe(false);
  });

  it('combines multiple same-day sessions, excludes breaks, and preserves active streak from yesterday', () => {
    const sessions: IFocusSessionRecord[] = [
      makeSession({ id: '1', year: 2026, month: 12, day: 19, minutes: 60 }),
      makeSession({ id: '2', year: 2026, month: 12, day: 20, minutes: 35, hour: 9 }),
      makeSession({ id: '3', year: 2026, month: 12, day: 20, minutes: 30, hour: 15 }),
      // Break session today must NOT count toward streak
      makeSession({ id: '4', year: 2026, month: 12, day: 21, minutes: 90, kind: 'short-break' }),
    ];
    const now = new Date(2026, 11, 21, 16, 0, 0).getTime();
    const res = calculateStreak(sessions, 60, now);
    expect(res.currentStreak).toBe(2);
    expect(res.longestStreak).toBe(2);
    expect(res.todayMinutes).toBe(0);
    expect(res.todayMetGoal).toBe(false);
  });

  it('uses local calendar day boundaries correctly', () => {
    const lateNight = new Date(2026, 11, 21, 23, 50, 0).getTime();
    expect(toLocalDateKey(lateNight)).toBe('2026-12-21');

    const res = calculateStreak(
      [makeSession({ id: 'late', year: 2026, month: 12, day: 21, hour: 23, minutes: 60 })],
      60,
      lateNight,
    );
    expect(res.currentStreak).toBe(1);
    expect(res.todayMetGoal).toBe(true);
  });
});
