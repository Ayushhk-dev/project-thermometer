/**
 * Chronological Focus Timeline aggregator.
 *
 * Uses existing local IFocusSessionRecord entries without fabricating data.
 * Respects local timezone, splits sessions spanning midnight across local days,
 * and separates focus vs break durations accurately.
 */
import type { IFocusSessionRecord } from '../types/domain';
import { shiftLocalDateKey, toLocalDateKey } from './streaks';

export type TimelineRange = 'day' | 'week' | 'month';

export interface ITimelineSegment {
  id: string;
  record: IFocusSessionRecord;
  dateKey: string;
  segmentStartMs: number;
  segmentEndMs: number;
  segmentDurationMs: number;
  isBreak: boolean;
  spansMidnight: boolean;
}

export interface ITimelineDaySummary {
  dateKey: string;
  dayLabel: string;
  dayNum: number;
  focusMinutes: number;
  breakMinutes: number;
  sessionCount: number;
  segments: ITimelineSegment[];
}

function startOfLocalDayMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0).getTime();
}

function endOfLocalDayMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 23, 59, 59, 999).getTime();
}

function isBreakRecord(record: IFocusSessionRecord): boolean {
  return record.kind === 'short-break' || record.kind === 'long-break';
}

/**
 * Splits a session record into per-local-day segments so sessions crossing
 * midnight contribute accurate durations to each calendar day.
 */
export function splitRecordAcrossDays(record: IFocusSessionRecord): ITimelineSegment[] {
  const start = record.startedAtMs;
  const end = Math.max(start, record.endedAtMs || start + record.durationMs);
  const startKey = toLocalDateKey(start);
  const endKey = toLocalDateKey(end);
  const spansMidnight = startKey !== endKey;

  if (!spansMidnight) {
    return [
      {
        id: `${record.id}_${startKey}`,
        record,
        dateKey: startKey,
        segmentStartMs: start,
        segmentEndMs: end,
        segmentDurationMs: Math.max(0, record.durationMs || end - start),
        isBreak: isBreakRecord(record),
        spansMidnight: false,
      },
    ];
  }

  const segments: ITimelineSegment[] = [];
  let cursorKey = startKey;
  let guard = 0;
  while (cursorKey <= endKey && guard < 14) {
    const dayStart = startOfLocalDayMs(cursorKey);
    const dayEnd = endOfLocalDayMs(cursorKey);
    const segStart = Math.max(start, dayStart);
    const segEnd = Math.min(end, dayEnd);
    if (segEnd > segStart) {
      segments.push({
        id: `${record.id}_${cursorKey}`,
        record,
        dateKey: cursorKey,
        segmentStartMs: segStart,
        segmentEndMs: segEnd,
        segmentDurationMs: segEnd - segStart,
        isBreak: isBreakRecord(record),
        spansMidnight: true,
      });
    }
    if (cursorKey === endKey) break;
    cursorKey = shiftLocalDateKey(cursorKey, 1);
    guard += 1;
  }
  return segments;
}

export function buildDayTimeline(
  sessions: IFocusSessionRecord[],
  dateKey: string,
): {
  dateKey: string;
  segments: ITimelineSegment[];
  hourlyFocusMinutes: number[];
  focusMinutes: number;
  breakMinutes: number;
} {
  const hourlyFocusMinutes = Array.from({ length: 24 }, () => 0);
  const segments: ITimelineSegment[] = [];
  let focusMs = 0;
  let breakMs = 0;

  for (const rec of sessions) {
    for (const seg of splitRecordAcrossDays(rec)) {
      if (seg.dateKey !== dateKey) continue;
      segments.push(seg);
      if (seg.isBreak) {
        breakMs += seg.segmentDurationMs;
      } else {
        focusMs += seg.segmentDurationMs;
        const hour = new Date(seg.segmentStartMs).getHours();
        hourlyFocusMinutes[hour] =
          (hourlyFocusMinutes[hour] ?? 0) + Math.round(seg.segmentDurationMs / 60_000);
      }
    }
  }

  segments.sort((a, b) => a.segmentStartMs - b.segmentStartMs);

  return {
    dateKey,
    segments,
    hourlyFocusMinutes,
    focusMinutes: Math.round(focusMs / 60_000),
    breakMinutes: Math.round(breakMs / 60_000),
  };
}

export function buildWeekTimeline(
  sessions: IFocusSessionRecord[],
  anchorDateKey: string,
): {
  days: ITimelineDaySummary[];
  totalFocusMinutes: number;
  totalBreakMinutes: number;
} {
  const [y, m, d] = anchorDateKey.split('-').map(Number);
  const dt = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  const dow = dt.getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const startKey = shiftLocalDateKey(anchorDateKey, mondayOffset);

  const days: ITimelineDaySummary[] = [];
  let totalFocusMinutes = 0;
  let totalBreakMinutes = 0;

  for (let i = 0; i < 7; i += 1) {
    const key = shiftLocalDateKey(startKey, i);
    const dayData = buildDayTimeline(sessions, key);
    const [yy, mm, dd] = key.split('-').map(Number);
    const cur = new Date(yy ?? 1970, (mm ?? 1) - 1, dd ?? 1);
    totalFocusMinutes += dayData.focusMinutes;
    totalBreakMinutes += dayData.breakMinutes;
    days.push({
      dateKey: key,
      dayLabel: cur.toLocaleDateString([], { weekday: 'short' }),
      dayNum: cur.getDate(),
      focusMinutes: dayData.focusMinutes,
      breakMinutes: dayData.breakMinutes,
      sessionCount: dayData.segments.filter((s) => !s.isBreak).length,
      segments: dayData.segments,
    });
  }

  return { days, totalFocusMinutes, totalBreakMinutes };
}

export function buildMonthTimeline(
  sessions: IFocusSessionRecord[],
  anchorDateKey: string,
): {
  year: number;
  monthIndex: number;
  monthLabel: string;
  days: ITimelineDaySummary[];
  totalFocusMinutes: number;
  totalBreakMinutes: number;
} {
  const [y, m] = anchorDateKey.split('-').map(Number);
  const year = y ?? new Date().getFullYear();
  const monthIndex = (m ?? 1) - 1;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const monthLabel = new Date(year, monthIndex, 1).toLocaleDateString([], {
    month: 'long',
    year: 'numeric',
  });

  const days: ITimelineDaySummary[] = [];
  let totalFocusMinutes = 0;
  let totalBreakMinutes = 0;

  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayData = buildDayTimeline(sessions, key);
    totalFocusMinutes += dayData.focusMinutes;
    totalBreakMinutes += dayData.breakMinutes;
    days.push({
      dateKey: key,
      dayLabel: new Date(year, monthIndex, d).toLocaleDateString([], { weekday: 'short' }),
      dayNum: d,
      focusMinutes: dayData.focusMinutes,
      breakMinutes: dayData.breakMinutes,
      sessionCount: dayData.segments.filter((s) => !s.isBreak).length,
      segments: dayData.segments,
    });
  }

  return { year, monthIndex, monthLabel, days, totalFocusMinutes, totalBreakMinutes };
}
