export interface IScheduleBlock {
  day: string;
  dateNum: string;
  isToday?: boolean;
  time: string;
  subject: string;
  task: string;
  durationMinutes: number;
  duration: string;
  reminder?: boolean;
  tone: 'teal' | 'slate' | 'muted';
}

export interface IWeekCalendarDay {
  key: string;
  weekday: string;
  dayNum: string;
  fullLabel: string;
  isToday?: boolean;
}

export const SAMPLE_WEEK_DAYS: readonly IWeekCalendarDay[] = [
  { key: 'mon', weekday: 'Mon', dayNum: '21', fullLabel: 'Mon, Dec 21' },
  { key: 'tue', weekday: 'Tue', dayNum: '22', fullLabel: 'Tue, Dec 22', isToday: true },
  { key: 'wed', weekday: 'Wed', dayNum: '23', fullLabel: 'Wed, Dec 23' },
  { key: 'thu', weekday: 'Thu', dayNum: '24', fullLabel: 'Thu, Dec 24' },
  { key: 'fri', weekday: 'Fri', dayNum: '25', fullLabel: 'Fri, Dec 25' },
  { key: 'sat', weekday: 'Sat', dayNum: '26', fullLabel: 'Sat, Dec 26' },
  { key: 'sun', weekday: 'Sun', dayNum: '27', fullLabel: 'Sun, Dec 27' },
] as const;

export const SAMPLE_SCHEDULE_BLOCKS: readonly IScheduleBlock[] = [
  { day: 'mon', dateNum: '21', time: '09:00', subject: 'Mathematics', task: 'Linear algebra proofs', durationMinutes: 50, duration: '50m', reminder: true, tone: 'teal' },
  { day: 'mon', dateNum: '21', time: '14:00', subject: 'Literature', task: 'Reading notes', durationMinutes: 35, duration: '35m', reminder: true, tone: 'slate' },
  { day: 'tue', dateNum: '22', isToday: true, time: '10:30', subject: 'Chemistry', task: 'Organic reactions Ch. 6', durationMinutes: 50, duration: '50m', reminder: true, tone: 'teal' },
  { day: 'wed', dateNum: '23', time: '08:30', subject: 'Physics', task: 'Magnetic effects outline', durationMinutes: 45, duration: '45m', reminder: true, tone: 'teal' },
  { day: 'thu', dateNum: '24', time: '15:00', subject: 'Mathematics', task: 'Problem set 4', durationMinutes: 75, duration: '75m', reminder: true, tone: 'teal' },
  { day: 'fri', dateNum: '25', time: '11:00', subject: 'Review', task: 'Weekly consolidation', durationMinutes: 30, duration: '30m', tone: 'slate' },
] as const;

export interface IChartPoint {
  label: string;
  minutes: number;
  sessions: number;
}

export const SAMPLE_DAILY_SERIES: readonly IChartPoint[] = [
  { label: 'Wed', minutes: 145, sessions: 3 },
  { label: 'Thu', minutes: 260, sessions: 5 },
  { label: 'Fri', minutes: 210, sessions: 4 },
  { label: 'Sat', minutes: 120, sessions: 2 },
  { label: 'Sun', minutes: 95, sessions: 2 },
  { label: 'Mon', minutes: 195, sessions: 4 },
  { label: 'Tue', minutes: 235, sessions: 5 },
] as const;

export const SAMPLE_WEEKLY_SERIES: readonly IChartPoint[] = [
  { label: 'W1', minutes: 640, sessions: 13 },
  { label: 'W2', minutes: 810, sessions: 17 },
  { label: 'W3', minutes: 720, sessions: 15 },
  { label: 'W4', minutes: 940, sessions: 19 },
  { label: 'W5', minutes: 880, sessions: 18 },
  { label: 'W6', minutes: 1260, sessions: 25 },
] as const;

export const SAMPLE_MONTHLY_SERIES: readonly IChartPoint[] = [
  { label: 'Jul', minutes: 2180, sessions: 44 },
  { label: 'Aug', minutes: 2540, sessions: 51 },
  { label: 'Sep', minutes: 2890, sessions: 58 },
  { label: 'Oct', minutes: 2420, sessions: 49 },
  { label: 'Nov', minutes: 3120, sessions: 62 },
  { label: 'Dec', minutes: 3450, sessions: 69 },
] as const;

export interface ISubjectShare {
  subject: string;
  minutes: number;
  sharePercent: number;
}

export const SAMPLE_ANALYTICS_SUBJECTS: readonly ISubjectShare[] = [
  { subject: 'Physics', minutes: 480, sharePercent: 38 },
  { subject: 'Mathematics', minutes: 375, sharePercent: 30 },
  { subject: 'Chemistry', minutes: 255, sharePercent: 20 },
  { subject: 'Focus session', minutes: 150, sharePercent: 12 },
] as const;

export interface ISessionHistoryEntry {
  id: string;
  subject: string;
  task: string;
  start: string;
  end: string;
  duration: string;
  status: 'Completed' | 'Interrupted';
}

export const SAMPLE_HISTORY: readonly ISessionHistoryEntry[] = [
  {
    id: 's-1',
    subject: 'Physics',
    task: 'Magnetic effects',
    start: 'Dec 22 · 09:00 AM',
    end: '09:50 AM',
    duration: '50m',
    status: 'Completed',
  },
  {
    id: 's-2',
    subject: 'Mathematics',
    task: 'Linear algebra proofs',
    start: 'Dec 21 · 02:15 PM',
    end: '03:05 PM',
    duration: '50m',
    status: 'Completed',
  },
  {
    id: 's-3',
    subject: 'Chemistry',
    task: 'Organic reactions Ch. 6',
    start: 'Dec 21 · 10:30 AM',
    end: '10:55 AM',
    duration: '25m',
    status: 'Completed',
  },
  {
    id: 's-4',
    subject: 'Focus session',
    task: '—',
    start: 'Dec 20 · 04:10 PM',
    end: '04:28 PM',
    duration: '18m',
    status: 'Interrupted',
  },
] as const;
