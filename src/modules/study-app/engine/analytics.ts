import type { IFocusSessionRecord } from '../types/domain';
import { shiftLocalDateKey, toLocalDateKey } from './streaks';

export interface IChartPoint {
  key: string;
  label: string;
  minutes: number;
  sessions: number;
}

export interface ISubjectSlice {
  subject: string;
  minutes: number;
  sessions: number;
  sharePercent: number;
}

export interface IAnalyticsSummary {
  totalFocusMinutes: number;
  completedSessions: number;
  interruptedSessions: number;
  todayFocusMinutes: number;
  averageSessionMinutes: number;
  uniqueSubjects: string[];
}

export type HistoryDateFilter = 'all' | '7d' | '30d' | 'today';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function getFocusSessions(
  sessions: readonly IFocusSessionRecord[],
): IFocusSessionRecord[] {
  return sessions.filter((s) => s.kind === 'focus');
}

export const DEFAULT_SESSION_LABEL = 'Focus session';

export function computeAnalyticsSummary(
  sessions: readonly IFocusSessionRecord[],
  nowMs: number = Date.now(),
): IAnalyticsSummary {
  const focus = getFocusSessions(sessions);
  const completed = focus.filter((s) => s.status === 'completed');
  const interrupted = focus.filter((s) => s.status === 'interrupted');
  const totalFocusMinutes = focus.reduce((sum, s) => sum + s.durationMs / 60_000, 0);
  const todayKey = toLocalDateKey(nowMs);
  const todayFocusMinutes = focus
    .filter((s) => toLocalDateKey(s.startedAtMs) === todayKey)
    .reduce((sum, s) => sum + s.durationMs / 60_000, 0);

  const uniqueSubjects = Array.from(
    new Set(focus.map((s) => s.subject.trim() || DEFAULT_SESSION_LABEL)),
  ).sort((a, b) => a.localeCompare(b));

  return {
    totalFocusMinutes: Math.round(totalFocusMinutes),
    completedSessions: completed.length,
    interruptedSessions: interrupted.length,
    todayFocusMinutes: Math.round(todayFocusMinutes),
    averageSessionMinutes: focus.length > 0 ? Math.round(totalFocusMinutes / focus.length) : 0,
    uniqueSubjects,
  };
}

export function buildDailySeries(
  sessions: readonly IFocusSessionRecord[],
  days: number = 7,
  nowMs: number = Date.now(),
): IChartPoint[] {
  const focus = getFocusSessions(sessions);
  const todayKey = toLocalDateKey(nowMs);
  const byDay = new Map<string, { minutes: number; sessions: number }>();

  for (const s of focus) {
    const key = toLocalDateKey(s.startedAtMs);
    const prev = byDay.get(key) ?? { minutes: 0, sessions: 0 };
    byDay.set(key, { minutes: prev.minutes + s.durationMs / 60_000, sessions: prev.sessions + 1 });
  }

  const points: IChartPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = shiftLocalDateKey(todayKey, -i);
    const parts = key.split('-').map(Number);
    const date = new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1);
    const entry = byDay.get(key) ?? { minutes: 0, sessions: 0 };
    const label =
      days <= 7 ? (DAY_NAMES[date.getDay()] ?? key.slice(5)) : key.slice(5);
    points.push({
      key,
      label,
      minutes: Math.round(entry.minutes),
      sessions: entry.sessions,
    });
  }
  return points;
}

export function buildWeeklySeries(
  sessions: readonly IFocusSessionRecord[],
  weeks: number = 8,
  nowMs: number = Date.now(),
): IChartPoint[] {
  const focus = getFocusSessions(sessions);
  const todayKey = toLocalDateKey(nowMs);
  const points: IChartPoint[] = [];

  for (let w = weeks - 1; w >= 0; w--) {
    const endKey = shiftLocalDateKey(todayKey, -w * 7);
    const startKey = shiftLocalDateKey(endKey, -6);
    let minutes = 0;
    let count = 0;
    for (const s of focus) {
      const key = toLocalDateKey(s.startedAtMs);
      if (key >= startKey && key <= endKey) {
        minutes += s.durationMs / 60_000;
        count += 1;
      }
    }
    points.push({
      key: `${startKey}..${endKey}`,
      label: startKey.slice(5),
      minutes: Math.round(minutes),
      sessions: count,
    });
  }
  return points;
}

export function buildMonthlySeries(
  sessions: readonly IFocusSessionRecord[],
  months: number = 6,
  nowMs: number = Date.now(),
): IChartPoint[] {
  const focus = getFocusSessions(sessions);
  const now = new Date(nowMs);
  const points: IChartPoint[] = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const prefix = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    let minutes = 0;
    let count = 0;
    for (const s of focus) {
      if (toLocalDateKey(s.startedAtMs).startsWith(prefix)) {
        minutes += s.durationMs / 60_000;
        count += 1;
      }
    }
    points.push({
      key: prefix,
      label: monthNames[date.getMonth()] ?? prefix,
      minutes: Math.round(minutes),
      sessions: count,
    });
  }
  return points;
}

export function buildSubjectDistribution(
  sessions: readonly IFocusSessionRecord[],
): ISubjectSlice[] {
  const focus = getFocusSessions(sessions);
  const bySubject = new Map<string, { minutes: number; sessions: number }>();
  let totalMinutes = 0;

  for (const s of focus) {
    const subject = s.subject.trim() || DEFAULT_SESSION_LABEL;
    const mins = s.durationMs / 60_000;
    totalMinutes += mins;
    const prev = bySubject.get(subject) ?? { minutes: 0, sessions: 0 };
    bySubject.set(subject, { minutes: prev.minutes + mins, sessions: prev.sessions + 1 });
  }

  return Array.from(bySubject.entries())
    .map(([subject, data]) => ({
      subject,
      minutes: Math.round(data.minutes),
      sessions: data.sessions,
      sharePercent: totalMinutes > 0 ? Math.round((data.minutes / totalMinutes) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

export function filterSessionHistory(params: {
  sessions: readonly IFocusSessionRecord[];
  dateFilter: HistoryDateFilter;
  subjectFilter: string;
  nowMs?: number;
}): IFocusSessionRecord[] {
  const nowMs = params.nowMs ?? Date.now();
  const todayKey = toLocalDateKey(nowMs);
  const cutoff7 = shiftLocalDateKey(todayKey, -6);
  const cutoff30 = shiftLocalDateKey(todayKey, -29);

  return getFocusSessions(params.sessions)
    .filter((s) => {
      const key = toLocalDateKey(s.startedAtMs);
      if (params.dateFilter === 'today' && key !== todayKey) return false;
      if (params.dateFilter === '7d' && key < cutoff7) return false;
      if (params.dateFilter === '30d' && key < cutoff30) return false;

      if (params.subjectFilter !== 'all') {
        const subject = s.subject.trim() || DEFAULT_SESSION_LABEL;
        if (subject !== params.subjectFilter) return false;
      }
      return true;
    })
    .sort((a, b) => b.startedAtMs - a.startedAtMs);
}

export function formatDurationCompact(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
