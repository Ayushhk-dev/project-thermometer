export type ThemeId =
  | 'abyss'
  | 'forest'
  | 'aurora'
  | 'ember'
  | 'crimson'
  | 'obsidian'
  | 'arctic'
  | 'sakura'
  | 'solar'
  | 'amethyst';

export type LegacyThemeId = 'abyssal' | 'slate' | 'moss';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed' | 'interrupted';

export type TimerKind = 'focus' | 'short-break' | 'long-break';

export type SessionStatus = 'completed' | 'interrupted';

export type NoiseChannelId =
  // Existing 13
  | 'heavy-rain'
  | 'thunderstorm'
  | 'fireplace'
  | 'coffee-shop'
  | 'library'
  | 'pink'
  | 'brown'
  | 'exam-hall'
  | 'light-rain'
  | 'room-fan'
  | 'ambient-piano'
  | 'airport'
  | 'white'
  // Lo-fi (5)
  | 'lofi-midnight-tape'
  | 'lofi-rainy-desk'
  | 'lofi-warm-rhodes'
  | 'lofi-dusty-vinyl'
  | 'lofi-slow-walk'
  // Classical (4)
  | 'classical-nocturne'
  | 'classical-strings'
  | 'classical-adagio'
  | 'classical-harp'
  // Noise & Nature (5)
  | 'nature-rainfall'
  | 'nature-monsoon'
  | 'nature-river-stream'
  | 'nature-forest-breeze'
  | 'nature-canyon-wind'
  // Ambient (4)
  | 'ambient-deep-drift'
  | 'ambient-orbital'
  | 'ambient-cinema-pad'
  | 'ambient-twilight-mist'
  // Frequency-inspired (5)
  | 'freq-40hz-hum'
  | 'freq-174hz-calm'
  | 'freq-285hz-soft'
  | 'freq-432hz-warm'
  | 'freq-528hz-glass'
  // Additional Atmospheric (4)
  | 'atmos-hearth-embers'
  | 'atmos-ocean-waves'
  | 'atmos-night-crickets'
  | 'atmos-window-drizzle';

export type DashboardRouteKey = 'focus' | 'break' | 'analytics' | 'schedule';

export type OverlayId = 'none' | 'settings' | 'music';

export type SettingsTabId =
  | 'general'
  | 'pomodoro'
  | 'appearance'
  | 'data'
  | 'notifications'
  | 'sound'
  | 'focus'
  | 'smart-break'
  | 'sync'
  | 'blocker';

export type AppEnforcementMode = 'warn' | 'close';

export type ThemeBackgroundMode = 'artwork' | 'atmospheric' | 'minimal';

export type FontStyleId = 'sans' | 'serif' | 'mono';

export type DensityId = 'airy' | 'balanced' | 'compact';

export type TimerDialVariant = 'ring' | 'ticks' | 'halo' | 'notched';

export interface ISessionLabel {
  subject: string;
  task: string;
}

export interface ITimerState {
  status: TimerStatus;
  kind: TimerKind;
  /** Configured duration for this session in milliseconds. */
  durationMs: number;
  /** Epoch ms when this session was first started (preserved across pauses). */
  sessionStartedAtMs: number | null;
  /** Epoch ms when the current running segment started. */
  segmentStartedAtMs: number | null;
  /** Epoch ms when the current running segment will reach 0. */
  endsAtMs: number | null;
  /** Remaining duration stored when paused or interrupted. */
  remainingMs: number;
  /** Accumulated actual focus/break elapsed ms before the current running segment. */
  elapsedBeforePauseMs: number;
  /** Optional subject and task linked to this timer. */
  label: ISessionLabel;
  /** Optional task ID linked from the Schedule. */
  linkedTaskId: string | null;
  /** Timestamp of completion when status === 'completed'. */
  completedAtMs: number | null;
  /** Unique ID preventing duplicate session recording on refresh/recovery. */
  sessionId: string | null;
}

export interface IFocusSessionRecord {
  id: string;
  kind: TimerKind;
  subject: string;
  task: string;
  startedAtMs: number;
  endedAtMs: number;
  durationMs: number;
  plannedDurationMs: number;
  status: SessionStatus;
  linkedTaskId: string | null;
  /** Optional origin metadata for Focus Together sessions (safe backward-compat). */
  source?: 'solo' | 'together';
  roomName?: string;
  roomId?: string;
  /** Optional workspace attribution for Workspace-launched sessions. */
  workspaceId?: string;
  workspaceName?: string;
}

export interface IScheduleTask {
  id: string;
  title: string;
  subject: string;
  /** Local calendar date YYYY-MM-DD */
  date: string;
  /** 24-hour local time HH:MM */
  time: string;
  durationMinutes: number;
  completed: boolean;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface IAppSettings {
  // General
  greetingEnabled: boolean;
  userName: string;
  showDateOnFocus: boolean;
  showQuoteOnFocus: boolean;
  startDestination: DashboardRouteKey;
  // Pomodoro
  focusDurationMinutes: number;
  shortBreakDurationMinutes: number;
  longBreakDurationMinutes: number;
  longBreakInterval: number;
  autoStartBreak: boolean;
  autoStartFocus: boolean;
  autoSwitchToBreak: boolean;
  dailyGoalMinutes: number;
  showStreakOnFocus: boolean;
  showShortcutsOnFocus: boolean;
  // Sound & Audio
  soundEnabled: boolean;
  clockSoundsEnabled: boolean;
  chimeVolume: number;
  // Notifications
  notificationsEnabled: boolean;
  // Appearance & Themes
  themeId: ThemeId;
  themeBackgroundMode: ThemeBackgroundMode;
  fontStyle: FontStyleId;
  density: DensityId;
  animationsEnabled: boolean;
  // Focus Behaviour
  focusModeFullscreen: boolean;
  focusModeHideDecor: boolean;
  pauseFocusOnBreak: boolean;
  // Windows Desktop Distraction Blocker & Tray (ignored on Web)
  websiteBlockingEnabled: boolean;
  blockedDomains: string[];
  allowlistDomains: string[];
  appBlockingEnabled: boolean;
  blockedApps: string[];
  appEnforcementMode: AppEnforcementMode;
  minimizeToTrayOnFocus: boolean;
}

export const DEFAULT_SETTINGS: IAppSettings = {
  greetingEnabled: true,
  userName: '',
  showDateOnFocus: true,
  showQuoteOnFocus: false,
  startDestination: 'focus',
  focusDurationMinutes: 50,
  shortBreakDurationMinutes: 10,
  longBreakDurationMinutes: 20,
  longBreakInterval: 4,
  autoStartBreak: false,
  autoStartFocus: false,
  autoSwitchToBreak: false,
  dailyGoalMinutes: 120,
  showStreakOnFocus: false,
  showShortcutsOnFocus: false,
  soundEnabled: true,
  clockSoundsEnabled: true,
  chimeVolume: 0.4,
  notificationsEnabled: false,
  themeId: 'abyss',
  themeBackgroundMode: 'artwork',
  fontStyle: 'sans',
  density: 'balanced',
  animationsEnabled: true,
  focusModeFullscreen: true,
  focusModeHideDecor: true,
  pauseFocusOnBreak: true,
  websiteBlockingEnabled: false,
  blockedDomains: [],
  allowlistDomains: [],
  appBlockingEnabled: false,
  blockedApps: [],
  appEnforcementMode: 'warn',
  minimizeToTrayOnFocus: true,
};

export interface IAudioState {
  channel: NoiseChannelId | null;
  volume: number;
  muted: boolean;
}

export const BACKUP_SCHEMA_VERSION = 1;

export interface IBackupPayload {
  app: 'thermometer';
  schemaVersion: number;
  exportedAt: string;
  sessions: IFocusSessionRecord[];
  tasks: IScheduleTask[];
  settings: IAppSettings;
}

export type ImportMode = 'merge' | 'replace';

export interface IImportSummary {
  sessionsAdded: number;
  sessionsUpdated: number;
  tasksAdded: number;
  tasksUpdated: number;
  mode: ImportMode;
}

export interface IThemeDefinition {
  id: ThemeId;
  name: string;
  atmosphere: string;
  description: string;
  dialVariant: TimerDialVariant;
  defaultFontStyle: FontStyleId;
  previewVoid: string;
  previewSurface: string;
  previewAccent: string;
  previewAccentSoft: string;
  previewSecondaryGlow: string;
  previewInk: string;
  previewMuted: string;
  previewImage?: string;
}
