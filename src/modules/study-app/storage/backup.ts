import {
  BACKUP_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  type IAppSettings,
  type IBackupPayload,
  type IFocusSessionRecord,
  type IImportSummary,
  type ImportMode,
  type IScheduleTask,
  type TimerKind,
} from '../types/domain';
import { normalizeThemeId } from '../themes/themes';

export type BackupParseResult =
  | { ok: true; payload: IBackupPayload; hasSettings: boolean }
  | { ok: false; error: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isValidCalendarDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function isValidClockTime(value: string): boolean {
  if (!TIME_RE.test(value)) return false;
  const [hh, mm] = value.split(':').map(Number);
  return hh !== undefined && mm !== undefined && hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

function isTimerKind(value: unknown): value is TimerKind {
  return value === 'focus' || value === 'short-break' || value === 'long-break';
}

function clampMinutes(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function sanitizeSettings(raw: unknown): IAppSettings {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS };
  const startDest =
    raw.startDestination === 'focus' ||
    raw.startDestination === 'break' ||
    raw.startDestination === 'analytics' ||
    raw.startDestination === 'schedule'
      ? raw.startDestination
      : DEFAULT_SETTINGS.startDestination;
  const bgMode =
    raw.themeBackgroundMode === 'artwork' ||
    raw.themeBackgroundMode === 'atmospheric' ||
    raw.themeBackgroundMode === 'minimal'
      ? raw.themeBackgroundMode
      : DEFAULT_SETTINGS.themeBackgroundMode;
  const fontStyle =
    raw.fontStyle === 'sans' || raw.fontStyle === 'serif' || raw.fontStyle === 'mono'
      ? raw.fontStyle
      : DEFAULT_SETTINGS.fontStyle;
  const density =
    raw.density === 'airy' || raw.density === 'balanced' || raw.density === 'compact'
      ? raw.density
      : DEFAULT_SETTINGS.density;
  const normalizedTheme = normalizeThemeId(raw.themeId) ?? DEFAULT_SETTINGS.themeId;

  return {
    greetingEnabled:
      typeof raw.greetingEnabled === 'boolean'
        ? raw.greetingEnabled
        : DEFAULT_SETTINGS.greetingEnabled,
    userName: typeof raw.userName === 'string' ? raw.userName.slice(0, 32) : DEFAULT_SETTINGS.userName,
    showDateOnFocus:
      typeof raw.showDateOnFocus === 'boolean'
        ? raw.showDateOnFocus
        : DEFAULT_SETTINGS.showDateOnFocus,
    showQuoteOnFocus:
      typeof raw.showQuoteOnFocus === 'boolean'
        ? raw.showQuoteOnFocus
        : DEFAULT_SETTINGS.showQuoteOnFocus,
    startDestination: startDest,
    focusDurationMinutes: clampMinutes(raw.focusDurationMinutes, DEFAULT_SETTINGS.focusDurationMinutes, 1, 240),
    shortBreakDurationMinutes: clampMinutes(
      raw.shortBreakDurationMinutes,
      DEFAULT_SETTINGS.shortBreakDurationMinutes,
      1,
      60,
    ),
    longBreakDurationMinutes: clampMinutes(
      raw.longBreakDurationMinutes,
      DEFAULT_SETTINGS.longBreakDurationMinutes,
      1,
      120,
    ),
    longBreakInterval: clampMinutes(raw.longBreakInterval, DEFAULT_SETTINGS.longBreakInterval, 1, 12),
    autoStartBreak:
      typeof raw.autoStartBreak === 'boolean'
        ? raw.autoStartBreak
        : DEFAULT_SETTINGS.autoStartBreak,
    autoStartFocus:
      typeof raw.autoStartFocus === 'boolean'
        ? raw.autoStartFocus
        : DEFAULT_SETTINGS.autoStartFocus,
    autoSwitchToBreak:
      typeof raw.autoSwitchToBreak === 'boolean'
        ? raw.autoSwitchToBreak
        : DEFAULT_SETTINGS.autoSwitchToBreak,
    dailyGoalMinutes: clampMinutes(raw.dailyGoalMinutes, DEFAULT_SETTINGS.dailyGoalMinutes, 5, 720),
    showStreakOnFocus:
      typeof raw.showStreakOnFocus === 'boolean'
        ? raw.showStreakOnFocus
        : DEFAULT_SETTINGS.showStreakOnFocus,
    showShortcutsOnFocus:
      typeof raw.showShortcutsOnFocus === 'boolean'
        ? raw.showShortcutsOnFocus
        : DEFAULT_SETTINGS.showShortcutsOnFocus,
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    clockSoundsEnabled:
      typeof raw.clockSoundsEnabled === 'boolean'
        ? raw.clockSoundsEnabled
        : DEFAULT_SETTINGS.clockSoundsEnabled,
    chimeVolume:
      typeof raw.chimeVolume === 'number' && Number.isFinite(raw.chimeVolume)
        ? Math.min(1, Math.max(0, raw.chimeVolume))
        : DEFAULT_SETTINGS.chimeVolume,
    notificationsEnabled:
      typeof raw.notificationsEnabled === 'boolean'
        ? raw.notificationsEnabled
        : DEFAULT_SETTINGS.notificationsEnabled,
    themeId: normalizedTheme,
    themeBackgroundMode: bgMode,
    fontStyle,
    density,
    animationsEnabled:
      typeof raw.animationsEnabled === 'boolean'
        ? raw.animationsEnabled
        : DEFAULT_SETTINGS.animationsEnabled,
    focusModeFullscreen:
      typeof raw.focusModeFullscreen === 'boolean'
        ? raw.focusModeFullscreen
        : DEFAULT_SETTINGS.focusModeFullscreen,
    focusModeHideDecor:
      typeof raw.focusModeHideDecor === 'boolean'
        ? raw.focusModeHideDecor
        : DEFAULT_SETTINGS.focusModeHideDecor,
    pauseFocusOnBreak:
      typeof raw.pauseFocusOnBreak === 'boolean'
        ? raw.pauseFocusOnBreak
        : DEFAULT_SETTINGS.pauseFocusOnBreak,
    websiteBlockingEnabled:
      typeof raw.websiteBlockingEnabled === 'boolean'
        ? raw.websiteBlockingEnabled
        : DEFAULT_SETTINGS.websiteBlockingEnabled,
    blockedDomains: Array.isArray(raw.blockedDomains)
      ? raw.blockedDomains.filter((d): d is string => typeof d === 'string' && d.trim().length > 0).slice(0, 200)
      : [...DEFAULT_SETTINGS.blockedDomains],
    allowlistDomains: Array.isArray(raw.allowlistDomains)
      ? raw.allowlistDomains.filter((d): d is string => typeof d === 'string' && d.trim().length > 0).slice(0, 200)
      : [...DEFAULT_SETTINGS.allowlistDomains],
    appBlockingEnabled:
      typeof raw.appBlockingEnabled === 'boolean'
        ? raw.appBlockingEnabled
        : DEFAULT_SETTINGS.appBlockingEnabled,
    blockedApps: Array.isArray(raw.blockedApps)
      ? raw.blockedApps.filter((a): a is string => typeof a === 'string' && a.trim().length > 0).slice(0, 100)
      : [...DEFAULT_SETTINGS.blockedApps],
    appEnforcementMode:
      raw.appEnforcementMode === 'close' || raw.appEnforcementMode === 'warn'
        ? raw.appEnforcementMode
        : DEFAULT_SETTINGS.appEnforcementMode,
    minimizeToTrayOnFocus:
      typeof raw.minimizeToTrayOnFocus === 'boolean'
        ? raw.minimizeToTrayOnFocus
        : DEFAULT_SETTINGS.minimizeToTrayOnFocus,
  };
}

function validateSession(raw: unknown, index: number): IFocusSessionRecord | string {
  if (!isRecord(raw)) return `Session entry #${index + 1} is not an object.`;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return `Session #${index + 1} is missing an id.`;
  if (!isTimerKind(raw.kind)) return `Session #${index + 1} has an invalid kind.`;
  if (typeof raw.subject !== 'string' || typeof raw.task !== 'string') {
    return `Session #${index + 1} must include string subject and task fields.`;
  }
  if (!isFinitePositive(raw.startedAtMs) || !isFinitePositive(raw.endedAtMs)) {
    return `Session #${index + 1} has invalid timestamps.`;
  }
  if (raw.endedAtMs < raw.startedAtMs) {
    return `Session #${index + 1} ends before it starts.`;
  }
  if (!isFiniteNonNegative(raw.durationMs) || !isFiniteNonNegative(raw.plannedDurationMs)) {
    return `Session #${index + 1} has invalid duration values.`;
  }
  if (raw.status !== 'completed' && raw.status !== 'interrupted') {
    return `Session #${index + 1} has an invalid status.`;
  }
  const linkedTaskId =
    raw.linkedTaskId === null || typeof raw.linkedTaskId === 'string' ? raw.linkedTaskId : null;

  return {
    id: raw.id,
    kind: raw.kind,
    subject: raw.subject,
    task: raw.task,
    startedAtMs: raw.startedAtMs,
    endedAtMs: raw.endedAtMs,
    durationMs: raw.durationMs,
    plannedDurationMs: raw.plannedDurationMs,
    status: raw.status,
    linkedTaskId,
  };
}

function validateTask(raw: unknown, index: number): IScheduleTask | string {
  if (!isRecord(raw)) return `Task entry #${index + 1} is not an object.`;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return `Task #${index + 1} is missing an id.`;
  if (typeof raw.title !== 'string' || !raw.title.trim()) return `Task #${index + 1} is missing a title.`;
  if (typeof raw.subject !== 'string') return `Task #${index + 1} must include a string subject.`;
  if (typeof raw.date !== 'string' || !isValidCalendarDate(raw.date)) {
    return `Task #${index + 1} has an invalid calendar date (expected valid YYYY-MM-DD).`;
  }
  if (typeof raw.time !== 'string' || !isValidClockTime(raw.time)) {
    return `Task #${index + 1} has an invalid time (expected 00:00–23:59).`;
  }
  if (
    typeof raw.durationMinutes !== 'number' ||
    !Number.isFinite(raw.durationMinutes) ||
    raw.durationMinutes < 1 ||
    raw.durationMinutes > 240
  ) {
    return `Task #${index + 1} durationMinutes must be between 1 and 240.`;
  }
  if (raw.completed !== undefined && typeof raw.completed !== 'boolean') {
    return `Task #${index + 1} has an invalid completed flag (expected boolean).`;
  }
  if (raw.reminderEnabled !== undefined && typeof raw.reminderEnabled !== 'boolean') {
    return `Task #${index + 1} has an invalid reminderEnabled flag (expected boolean).`;
  }

  return {
    id: raw.id,
    title: raw.title,
    subject: raw.subject,
    date: raw.date,
    time: raw.time,
    durationMinutes: Math.round(raw.durationMinutes),
    completed: raw.completed === true,
    reminderEnabled: raw.reminderEnabled === true,
    reminderMinutesBefore: clampMinutes(raw.reminderMinutesBefore, 10, 0, 180),
    createdAtMs: isFiniteNonNegative(raw.createdAtMs) ? raw.createdAtMs : 0,
    updatedAtMs: isFiniteNonNegative(raw.updatedAtMs) ? raw.updatedAtMs : 0,
  };
}

export function createBackupPayload(params: {
  sessions: IFocusSessionRecord[];
  tasks: IScheduleTask[];
  settings: IAppSettings;
  now?: Date;
}): IBackupPayload {
  return {
    app: 'thermometer',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: (params.now ?? new Date()).toISOString(),
    sessions: params.sessions,
    tasks: params.tasks,
    settings: params.settings,
  };
}

export function serializeBackup(payload: IBackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(jsonText: string): BackupParseResult {
  if (!jsonText.trim()) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Choose an unmodified Thermometer backup.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  if (parsed.app !== 'thermometer') {
    return { ok: false, error: 'This file is not a Thermometer backup (missing app identifier).' };
  }

  if (typeof parsed.schemaVersion !== 'number' || parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup schema version (${String(parsed.schemaVersion)}). Expected version ${BACKUP_SCHEMA_VERSION}.`,
    };
  }

  if (!Array.isArray(parsed.sessions) || !Array.isArray(parsed.tasks)) {
    return { ok: false, error: 'Backup must include sessions and tasks arrays.' };
  }

  const sessions: IFocusSessionRecord[] = [];
  const seenSessionIds = new Set<string>();
  for (let i = 0; i < parsed.sessions.length; i++) {
    const validated = validateSession(parsed.sessions[i], i);
    if (typeof validated === 'string') return { ok: false, error: validated };
    if (seenSessionIds.has(validated.id)) {
      return { ok: false, error: `Duplicate session id "${validated.id}" in backup file.` };
    }
    seenSessionIds.add(validated.id);
    sessions.push(validated);
  }

  const tasks: IScheduleTask[] = [];
  const seenTaskIds = new Set<string>();
  for (let i = 0; i < parsed.tasks.length; i++) {
    const validated = validateTask(parsed.tasks[i], i);
    if (typeof validated === 'string') return { ok: false, error: validated };
    if (seenTaskIds.has(validated.id)) {
      return { ok: false, error: `Duplicate task id "${validated.id}" in backup file.` };
    }
    seenTaskIds.add(validated.id);
    tasks.push(validated);
  }

  const hasSettings = isRecord(parsed.settings);
  const settings = sanitizeSettings(parsed.settings);
  const exportedAt =
    typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString();

  return {
    ok: true,
    hasSettings,
    payload: {
      app: 'thermometer',
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt,
      sessions,
      tasks,
      settings,
    },
  };
}

export function planBackupImport(params: {
  existingSessions: IFocusSessionRecord[];
  existingTasks: IScheduleTask[];
  existingSettings?: IAppSettings;
  incoming: IBackupPayload;
  mode: ImportMode;
  overwriteSettings?: boolean;
}): {
  sessions: IFocusSessionRecord[];
  tasks: IScheduleTask[];
  settings: IAppSettings;
  summary: IImportSummary;
} {
  const { existingSessions, existingTasks, existingSettings, incoming, mode, overwriteSettings } =
    params;

  if (mode === 'replace') {
    return {
      sessions: incoming.sessions,
      tasks: incoming.tasks,
      settings: incoming.settings,
      summary: {
        sessionsAdded: incoming.sessions.length,
        sessionsUpdated: 0,
        tasksAdded: incoming.tasks.length,
        tasksUpdated: 0,
        mode,
      },
    };
  }

  const sessionMap = new Map<string, IFocusSessionRecord>(
    existingSessions.map((s) => [s.id, s]),
  );
  let sessionsAdded = 0;
  let sessionsUpdated = 0;
  for (const s of incoming.sessions) {
    if (sessionMap.has(s.id)) sessionsUpdated += 1;
    else sessionsAdded += 1;
    sessionMap.set(s.id, s);
  }

  const taskMap = new Map<string, IScheduleTask>(existingTasks.map((t) => [t.id, t]));
  let tasksAdded = 0;
  let tasksUpdated = 0;
  for (const t of incoming.tasks) {
    const prev = taskMap.get(t.id);
    if (prev) {
      if (t.updatedAtMs >= prev.updatedAtMs) {
        taskMap.set(t.id, t);
        tasksUpdated += 1;
      }
    } else {
      taskMap.set(t.id, t);
      tasksAdded += 1;
    }
  }

  const nextSettings =
    overwriteSettings || !existingSettings ? incoming.settings : existingSettings;

  return {
    sessions: Array.from(sessionMap.values()).sort((a, b) => b.startedAtMs - a.startedAtMs),
    tasks: Array.from(taskMap.values()).sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`),
    ),
    settings: nextSettings,
    summary: {
      sessionsAdded,
      sessionsUpdated,
      tasksAdded,
      tasksUpdated,
      mode,
    },
  };
}
