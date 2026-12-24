import type { IFocusSessionRecord } from '../types/domain';

/**
 * Formats a timestamp as a local calendar day key (YYYY-MM-DD) using the
 * user's device timezone rather than UTC, so late-night sessions stay on the
 * right local day.
 */
export function toLocalDateKey(timestampMs: number): string {
  const date = new Date(timestampMs);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const parts = dateKey.split('-').map(Number);
  const y = parts[0] ?? 1970;
  const m = (parts[1] ?? 1) - 1;
  const d = parts[2] ?? 1;
  const date = new Date(y, m, d + deltaDays);
  return toLocalDateKey(date.getTime());
}

export function getDailyFocusMinutesMap(
  sessions: readonly IFocusSessionRecord[],
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const session of sessions) {
    // Breaks never count toward focus goals or streaks.
    if (session.kind !== 'focus') continue;
    const key = toLocalDateKey(session.startedAtMs);
    const prev = totals.get(key) ?? 0;
    totals.set(key, prev + session.durationMs / 60_000);
  }
  return totals;
}

export interface IStreakSummary {
  currentStreak: number;
  longestStreak: number;
  todayMinutes: number;
  todayMetGoal: boolean;
  dailyGoalMinutes: number;
}

export function calculateStreak(
  sessions: readonly IFocusSessionRecord[],
  dailyGoalMinutes: number,
  nowMs: number = Date.now(),
): IStreakSummary {
  const goal = Math.max(1, dailyGoalMinutes);
  const map = getDailyFocusMinutesMap(sessions);
  const todayKey = toLocalDateKey(nowMs);
  const todayMinutes = map.get(todayKey) ?? 0;
  const todayMetGoal = todayMinutes >= goal;

  // Current streak: start from today if met, otherwise allow yesterday so an
  // active streak isn't prematurely broken before the user finishes today.
  let currentStreak = 0;
  let cursor = todayMetGoal ? todayKey : shiftLocalDateKey(todayKey, -1);
  while ((map.get(cursor) ?? 0) >= goal) {
    currentStreak += 1;
    cursor = shiftLocalDateKey(cursor, -1);
  }

  // Longest streak across all qualifying local dates.
  const qualifyingDays = Array.from(map.entries())
    .filter(([, mins]) => mins >= goal)
    .map(([key]) => key)
    .sort();

  let longestStreak = 0;
  let run = 0;
  let prevDay: string | null = null;
  for (const day of qualifyingDays) {
    if (prevDay !== null && shiftLocalDateKey(prevDay, 1) === day) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDay = day;
  }

  return {
    currentStreak,
    longestStreak,
    todayMinutes: Math.round(todayMinutes),
    todayMetGoal,
    dailyGoalMinutes: goal,
  };
}
