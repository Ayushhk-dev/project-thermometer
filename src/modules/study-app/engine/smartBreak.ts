/**
 * Local-first Smart Break System engine.
 *
 * Tracks accumulated ACTIVE focus time (never confusing paused/stopped
 * wall-clock time with focus), manages Microbreaks & Long breaks, snoozes,
 * skips, guided break activities (zero medical claims), and break analytics.
 */

export type BreakKind = 'micro' | 'long';

export interface ISmartBreakActivity {
  id: string;
  label: string;
  description: string;
}

export const BREAK_ACTIVITIES: readonly ISmartBreakActivity[] = [
  { id: 'eye-rest', label: 'Eye rest', description: 'Look away from your screen toward something in the distance.' },
  { id: 'short-walk', label: 'Short walk', description: 'Step away from your desk and move around for a minute.' },
  { id: 'hydration', label: 'Hydration', description: 'Take a slow sip of water before starting again.' },
  { id: 'quiet-reset', label: 'Quiet reset', description: 'Pause, lower your shoulders, and take a few calm breaths.' },
  { id: 'stretching', label: 'Stretching', description: 'Gently roll your neck, wrists, and shoulders.' },
  { id: 'screen-free', label: 'Screen-free pause', description: 'Rest away from screens and notifications for a moment.' },
] as const;

export interface ISmartBreakSettings {
  enabled: boolean;
  focusIntervalMinutes: number;
  microbreakMinutes: number;
  longBreakMinutes: number;
  /** Suggest a long break after this many completed microbreaks. */
  longBreakFrequency: number;
  snoozeMinutes: number;
  showGuidedActivities: boolean;
  autoSwitchBreakAudio: boolean;
  autoLowerVolumeOnBreak: boolean;
}

export const DEFAULT_SMART_BREAK_SETTINGS: ISmartBreakSettings = {
  enabled: true,
  focusIntervalMinutes: 25,
  microbreakMinutes: 2,
  longBreakMinutes: 15,
  longBreakFrequency: 3,
  snoozeMinutes: 5,
  showGuidedActivities: true,
  autoSwitchBreakAudio: false,
  autoLowerVolumeOnBreak: false,
};

export interface ISmartBreakStats {
  completedMicrobreaks: number;
  completedLongBreaks: number;
  skippedBreaks: number;
  snoozedReminders: number;
  totalBreakDurationMs: number;
  focusTimeBetweenBreaksMs: number[];
}

export const EMPTY_SMART_BREAK_STATS: ISmartBreakStats = {
  completedMicrobreaks: 0,
  completedLongBreaks: 0,
  skippedBreaks: 0,
  snoozedReminders: 0,
  totalBreakDurationMs: 0,
  focusTimeBetweenBreaksMs: [],
};

export interface ISmartBreakState {
  settings: ISmartBreakSettings;
  stats: ISmartBreakStats;
  /** Accumulated active focus ms since the last break/skip. */
  accumulatedActiveFocusMs: number;
  /** Number of microbreaks completed since the last long break. */
  microbreaksSinceLong: number;
  /** Epoch ms until which reminders are snoozed (null when not snoozed). */
  snoozedUntilMs: number | null;
  /** Last activity suggestion index for clean rotation. */
  activityIndex: number;
  /** Whether a reminder is currently recommended. */
  reminderDue: boolean;
  /** Kind of break currently recommended. */
  recommendedKind: BreakKind;
}

export const SMART_BREAK_STORAGE_KEY = 'thermometer_smart_break_v1';

export function createDefaultSmartBreakState(): ISmartBreakState {
  return {
    settings: { ...DEFAULT_SMART_BREAK_SETTINGS },
    stats: { ...EMPTY_SMART_BREAK_STATS, focusTimeBetweenBreaksMs: [] },
    accumulatedActiveFocusMs: 0,
    microbreaksSinceLong: 0,
    snoozedUntilMs: null,
    activityIndex: 0,
    reminderDue: false,
    recommendedKind: 'micro',
  };
}

export function loadSmartBreakState(): ISmartBreakState {
  if (typeof window === 'undefined') return createDefaultSmartBreakState();
  try {
    const raw = window.localStorage.getItem(SMART_BREAK_STORAGE_KEY);
    if (!raw) return createDefaultSmartBreakState();
    const parsed = JSON.parse(raw) as Partial<ISmartBreakState>;
    const base = createDefaultSmartBreakState();
    return {
      ...base,
      ...parsed,
      settings: { ...DEFAULT_SMART_BREAK_SETTINGS, ...(parsed.settings ?? {}) },
      stats: {
        ...EMPTY_SMART_BREAK_STATS,
        ...(parsed.stats ?? {}),
        focusTimeBetweenBreaksMs: Array.isArray(parsed.stats?.focusTimeBetweenBreaksMs)
          ? parsed.stats.focusTimeBetweenBreaksMs
          : [],
      },
    };
  } catch {
    return createDefaultSmartBreakState();
  }
}

export function saveSmartBreakState(state: ISmartBreakState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SMART_BREAK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function getRecommendedBreakKind(state: ISmartBreakState): BreakKind {
  return state.microbreaksSinceLong >= state.settings.longBreakFrequency ? 'long' : 'micro';
}

/**
 * Advances accumulated active focus time ONLY when the focus timer is actively
 * running. Never triggers while stopped, idle, or paused.
 */
export function advanceActiveFocus(
  state: ISmartBreakState,
  deltaActiveMs: number,
  isFocusRunning: boolean,
  nowMs: number,
): ISmartBreakState {
  if (!isFocusRunning || !state.settings.enabled || deltaActiveMs <= 0) {
    return state;
  }

  const nextAccumulated = state.accumulatedActiveFocusMs + deltaActiveMs;
  const thresholdMs = Math.max(1, state.settings.focusIntervalMinutes) * 60_000;
  const isSnoozed = state.snoozedUntilMs !== null && nowMs < state.snoozedUntilMs;

  if (!isSnoozed && nextAccumulated >= thresholdMs) {
    return {
      ...state,
      accumulatedActiveFocusMs: nextAccumulated,
      snoozedUntilMs: null,
      reminderDue: true,
      recommendedKind: getRecommendedBreakKind(state),
    };
  }

  return {
    ...state,
    accumulatedActiveFocusMs: nextAccumulated,
  };
}

export function snoozeSmartBreak(state: ISmartBreakState, nowMs: number): ISmartBreakState {
  const snoozeMs = Math.max(1, state.settings.snoozeMinutes) * 60_000;
  return {
    ...state,
    reminderDue: false,
    snoozedUntilMs: nowMs + snoozeMs,
    stats: {
      ...state.stats,
      snoozedReminders: state.stats.snoozedReminders + 1,
    },
  };
}

export function skipSmartBreak(state: ISmartBreakState): ISmartBreakState {
  return {
    ...state,
    reminderDue: false,
    snoozedUntilMs: null,
    accumulatedActiveFocusMs: 0,
    stats: {
      ...state.stats,
      skippedBreaks: state.stats.skippedBreaks + 1,
    },
  };
}

export function recordCompletedBreak(
  state: ISmartBreakState,
  kind: BreakKind,
  durationMs: number,
): ISmartBreakState {
  const nextIntervals =
    state.accumulatedActiveFocusMs > 0
      ? [...state.stats.focusTimeBetweenBreaksMs, state.accumulatedActiveFocusMs].slice(-100)
      : state.stats.focusTimeBetweenBreaksMs;

  return {
    ...state,
    reminderDue: false,
    snoozedUntilMs: null,
    accumulatedActiveFocusMs: 0,
    microbreaksSinceLong: kind === 'long' ? 0 : state.microbreaksSinceLong + 1,
    activityIndex: (state.activityIndex + 1) % BREAK_ACTIVITIES.length,
    stats: {
      ...state.stats,
      completedMicrobreaks:
        state.stats.completedMicrobreaks + (kind === 'micro' ? 1 : 0),
      completedLongBreaks:
        state.stats.completedLongBreaks + (kind === 'long' ? 1 : 0),
      totalBreakDurationMs: state.stats.totalBreakDurationMs + Math.max(0, durationMs),
      focusTimeBetweenBreaksMs: nextIntervals,
    },
  };
}

export function computeBreakAnalyticsSummary(stats: ISmartBreakStats) {
  const totalCompleted = stats.completedMicrobreaks + stats.completedLongBreaks;
  const totalBreakMinutes = Math.round(stats.totalBreakDurationMs / 60_000);
  const avgFocusBetweenMs =
    stats.focusTimeBetweenBreaksMs.length > 0
      ? stats.focusTimeBetweenBreaksMs.reduce((sum, v) => sum + v, 0) /
        stats.focusTimeBetweenBreaksMs.length
      : 0;
  return {
    totalCompleted,
    completedMicrobreaks: stats.completedMicrobreaks,
    completedLongBreaks: stats.completedLongBreaks,
    skippedBreaks: stats.skippedBreaks,
    snoozedReminders: stats.snoozedReminders,
    totalBreakMinutes,
    avgMinutesBetweenBreaks: Math.round(avgFocusBetweenMs / 60_000),
  };
}
