import { isProtectedProcess, normalizeProcessName } from './blocker';

export type BlockerPlatform = 'windows' | 'linux' | 'android' | 'web';

export type BlockerCategory =
  | 'social'
  | 'games'
  | 'entertainment'
  | 'video'
  | 'other';

export type BlockerPresetKind = 'study' | 'work' | 'sleep' | 'custom';

export type BlockerPermissionStatus =
  | 'not_requested'
  | 'required'
  | 'granted'
  | 'denied'
  | 'revoked'
  | 'not_supported';

export type BlockerPermissionId =
  | 'foreground_monitoring'
  | 'installed_apps'
  | 'usage_access'
  | 'overlay'
  | 'notifications'
  | 'background_operation'
  | 'auto_startup';

export interface IBlockerPermissionEntry {
  id: BlockerPermissionId;
  title: string;
  description: string;
  whyNeeded: string;
  dataAccessed: string;
  howToRevoke: string;
  optional: boolean;
  status: BlockerPermissionStatus;
}

export interface IBlockerAppTarget {
  id: string;
  platform: 'windows' | 'linux' | 'android';
  name: string;
  /** Normalized unique identifier: lowercase process name (Windows/Linux) or package name (Android). */
  identifier: string;
  exePath?: string;
  processName?: string;
  packageName?: string;
  category: BlockerCategory;
  enabled: boolean;
  selectedAtMs: number;
  isRecommended?: boolean;
  iconDataUrl?: string;
}

export interface IBlockerDiscoveredApp {
  platform: 'windows' | 'linux' | 'android';
  name: string;
  identifier: string;
  exePath?: string;
  processName?: string;
  packageName?: string;
  category: BlockerCategory;
  isRecommended?: boolean;
  iconDataUrl?: string;
}

export interface IBlockerProfile {
  id: string;
  name: string;
  isPreset: boolean;
  presetKind: BlockerPresetKind;
  enabled: boolean;
  appIds: string[];
  /** Days of week 0 = Sunday .. 6 = Saturday in local time. */
  activeDays: number[];
  /** Local 24-hour clock "HH:mm". Supports overnight crossover (e.g. "22:00" to "06:00"). */
  startTime: string;
  endTime: string;
  /** Default waiting delay in minutes (0..30). Zero means no extra delay, NOT bypass. */
  delayMinutes: number;
  focusLockEnabled: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type BlockerEventType =
  | 'attempt'
  | 'wait_started'
  | 'wait_completed'
  | 'override'
  | 'opened_after_unlock';

export interface IBlockerEvent {
  id: string;
  appId: string;
  appName: string;
  type: BlockerEventType;
  timestampMs: number;
  profileId: string | null;
  focusSessionId: string | null;
  delayMinutes: number;
  overridden: boolean;
}

export interface IBlockerUsageEntry {
  appId: string;
  appName: string;
  category: BlockerCategory;
  /** Local YYYY-MM-DD key. */
  dateKey: string;
  foregroundMs: number;
  complete: boolean;
}

export interface IBlockerProtectionSession {
  id: string;
  startedAtMs: number;
  endedAtMs: number | null;
  profileId: string | null;
  focusSessionId: string | null;
  durationMs: number;
  status: 'active' | 'completed' | 'overridden';
}

export interface IBlockerWaitState {
  appId: string;
  startedAtMs: number;
  expiresAtMs: number;
  delayMinutes: number;
}

export interface IBlockerState {
  version: 1;
  selectedApps: IBlockerAppTarget[];
  profiles: IBlockerProfile[];
  events: IBlockerEvent[];
  usage: IBlockerUsageEntry[];
  protectionSessions: IBlockerProtectionSession[];
  focusLockEnabled: boolean;
  defaultDelayMinutes: number;
  /** Optional temporary manual override window (epoch ms). */
  manualOverrideUntilMs: number | null;
  /** Active manual profile override ID (explicit user activation outside schedule). */
  manualActiveProfileId: string | null;
  /** Optional per-user startup preference (Windows opt-in). */
  autoStartEnabled: boolean;
  onboardingDismissed: boolean;
}

export type BlockOutcome =
  | 'unblocked'
  | 'waiting'
  | 'locked'
  | 'eligible_to_open';

export interface IBlockEvaluationInput {
  state: IBlockerState;
  appId: string;
  nowMs: number;
  /** Derived directly from Thermometer's existing focusTimer.status === 'running'. */
  focusSessionRunning: boolean;
  focusSessionId?: string | null;
  activeWait?: IBlockerWaitState | null;
}

export interface IBlockEvaluationResult {
  outcome: BlockOutcome;
  appSelected: boolean;
  appEnabled: boolean;
  scheduleActive: boolean;
  focusLockActive: boolean;
  overrideActive: boolean;
  waitRemainingMs: number;
  waitExpired: boolean;
  activeProfiles: IBlockerProfile[];
  primaryProfile: IBlockerProfile | null;
  reason:
    | 'not_selected'
    | 'disabled'
    | 'override_active'
    | 'no_active_condition'
    | 'waiting'
    | 'focus_active'
    | 'schedule_active'
    | 'both_active'
    | 'eligible_to_open';
  canOverride: boolean;
  canOpenApp: boolean;
}

export const BLOCKER_KV_KEY = 'blockerState_v1';

export const BLOCKER_CATEGORY_LABELS: Record<BlockerCategory, string> = {
  social: 'Social media',
  games: 'Games',
  entertainment: 'Entertainment',
  video: 'Video & streaming',
  other: 'Other',
};

export interface IRecommendedAppTemplate {
  name: string;
  category: BlockerCategory;
  windowsNames: string[];
  androidPackages: string[];
}

/**
 * Curated suggestions only — never automatically selected or blocked.
 * Users explicitly choose what to add.
 */
export const RECOMMENDED_DISTRACTION_TEMPLATES: readonly IRecommendedAppTemplate[] = [
  {
    name: 'Discord',
    category: 'social',
    windowsNames: ['discord'],
    androidPackages: ['com.discord'],
  },
  {
    name: 'Instagram',
    category: 'social',
    windowsNames: ['instagram'],
    androidPackages: ['com.instagram.android'],
  },
  {
    name: 'TikTok',
    category: 'social',
    windowsNames: ['tiktok'],
    androidPackages: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'],
  },
  {
    name: 'X (Twitter)',
    category: 'social',
    windowsNames: ['twitter'],
    androidPackages: ['com.twitter.android'],
  },
  {
    name: 'Reddit',
    category: 'social',
    windowsNames: ['reddit'],
    androidPackages: ['com.reddit.frontpage'],
  },
  {
    name: 'YouTube',
    category: 'video',
    windowsNames: ['youtube'],
    androidPackages: ['com.google.android.youtube'],
  },
  {
    name: 'Netflix',
    category: 'video',
    windowsNames: ['netflix'],
    androidPackages: ['com.netflix.mediaclient'],
  },
  {
    name: 'Twitch',
    category: 'video',
    windowsNames: ['twitch'],
    androidPackages: ['tv.twitch.android.app'],
  },
  {
    name: 'Steam',
    category: 'games',
    windowsNames: ['steam'],
    androidPackages: ['com.valvesoftware.android.steam.community'],
  },
  {
    name: 'Epic Games Launcher',
    category: 'games',
    windowsNames: ['epicgameslauncher', 'epic games launcher'],
    androidPackages: [],
  },
  {
    name: 'Spotify',
    category: 'entertainment',
    windowsNames: ['spotify'],
    androidPackages: ['com.spotify.music'],
  },
  {
    name: 'Roblox',
    category: 'games',
    windowsNames: ['robloxplayerbeta', 'roblox'],
    androidPackages: ['com.roblox.client'],
  },
];

export function classifyAppCategory(name: string, identifier: string): {
  category: BlockerCategory;
  isRecommended: boolean;
} {
  const n = name.toLowerCase();
  const id = identifier.toLowerCase();
  for (const tpl of RECOMMENDED_DISTRACTION_TEMPLATES) {
    if (
      tpl.windowsNames.some((w) => id === w || n.includes(w)) ||
      tpl.androidPackages.some((pkg) => id === pkg.toLowerCase())
    ) {
      return { category: tpl.category, isRecommended: true };
    }
  }
  if (/game|steam|epic|roblox|valorant|minecraft|genshin|pubg|clash/.test(`${n} ${id}`)) {
    return { category: 'games', isRecommended: false };
  }
  if (/youtube|netflix|twitch|disney|prime video|hulu|vlc|plex/.test(`${n} ${id}`)) {
    return { category: 'video', isRecommended: false };
  }
  if (/discord|instagram|tiktok|facebook|snapchat|whatsapp|telegram|reddit|twitter/.test(`${n} ${id}`)) {
    return { category: 'social', isRecommended: false };
  }
  if (/spotify|music|podcast|netflix|movie|media/.test(`${n} ${id}`)) {
    return { category: 'entertainment', isRecommended: false };
  }
  return { category: 'other', isRecommended: false };
}

export function createDefaultProfiles(nowMs: number = Date.now()): IBlockerProfile[] {
  return [
    {
      id: 'preset_study',
      name: 'Study',
      isPreset: true,
      presetKind: 'study',
      enabled: false,
      appIds: [],
      activeDays: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '12:00',
      delayMinutes: 2,
      focusLockEnabled: true,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    },
    {
      id: 'preset_work',
      name: 'Work',
      isPreset: true,
      presetKind: 'work',
      enabled: false,
      appIds: [],
      activeDays: [1, 2, 3, 4, 5],
      startTime: '13:00',
      endTime: '17:00',
      delayMinutes: 2,
      focusLockEnabled: true,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    },
    {
      id: 'preset_sleep',
      name: 'Sleep',
      isPreset: true,
      presetKind: 'sleep',
      enabled: false,
      appIds: [],
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: '22:30',
      endTime: '06:30',
      delayMinutes: 5,
      focusLockEnabled: false,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    },
    {
      id: 'preset_custom',
      name: 'Custom',
      isPreset: true,
      presetKind: 'custom',
      enabled: false,
      appIds: [],
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: '18:00',
      endTime: '20:00',
      delayMinutes: 1,
      focusLockEnabled: true,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    },
  ];
}

export function createEmptyBlockerState(nowMs: number = Date.now()): IBlockerState {
  return {
    version: 1,
    selectedApps: [],
    profiles: createDefaultProfiles(nowMs),
    events: [],
    usage: [],
    protectionSessions: [],
    focusLockEnabled: true,
    defaultDelayMinutes: 2,
    manualOverrideUntilMs: null,
    manualActiveProfileId: null,
    autoStartEnabled: false,
    onboardingDismissed: false,
  };
}

function parseClockMinutes(clock: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(clock.trim());
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

/**
 * Checks whether a profile schedule is active at `nowMs` in the user's local timezone.
 * Correctly handles overnight/midnight-crossing ranges (e.g. 22:30 -> 06:30).
 */
export function isProfileScheduleActive(profile: IBlockerProfile, nowMs: number): boolean {
  if (!profile.enabled) return false;
  const startMin = parseClockMinutes(profile.startTime);
  const endMin = parseClockMinutes(profile.endTime);
  if (startMin === null || endMin === null || startMin === endMin) return false;

  const dt = new Date(nowMs);
  const day = dt.getDay();
  const prevDay = (day + 6) % 7;
  const minutesNow = dt.getHours() * 60 + dt.getMinutes();

  if (startMin < endMin) {
    return profile.activeDays.includes(day) && minutesNow >= startMin && minutesNow < endMin;
  }

  // Overnight window crosses midnight:
  // - Late evening portion belongs to today's activeDay.
  // - Early morning portion belongs to yesterday's activeDay.
  if (minutesNow >= startMin) {
    return profile.activeDays.includes(day);
  }
  if (minutesNow < endMin) {
    return profile.activeDays.includes(prevDay);
  }
  return false;
}

/**
 * Returns the next local activation timestamp (epoch ms) for a profile within the next 8 days.
 */
export function getNextProfileActivationMs(profile: IBlockerProfile, nowMs: number): number | null {
  if (!profile.enabled || profile.activeDays.length === 0) return null;
  const startMin = parseClockMinutes(profile.startTime);
  if (startMin === null) return null;
  const startHour = Math.floor(startMin / 60);
  const startMinute = startMin % 60;

  const base = new Date(nowMs);
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + offset,
      startHour,
      startMinute,
      0,
      0,
    );
    if (candidate.getTime() <= nowMs) continue;
    if (profile.activeDays.includes(candidate.getDay())) {
      return candidate.getTime();
    }
  }
  return null;
}

/**
 * Deterministic ordering for overlapping active profiles:
 * 1. Manually activated profile first
 * 2. Custom profiles before presets
 * 3. Higher delayMinutes first
 * 4. Alphabetical by name for stable tie-breaking
 */
export function getActiveProfilesForApp(
  state: IBlockerState,
  appId: string,
  nowMs: number,
): IBlockerProfile[] {
  const matches = state.profiles.filter((profile) => {
    const coversApp = profile.appIds.length === 0 || profile.appIds.includes(appId);
    if (!coversApp) return false;
    const manualMatch = state.manualActiveProfileId === profile.id;
    return manualMatch || isProfileScheduleActive(profile, nowMs);
  });

  return matches.sort((a, b) => {
    const aManual = state.manualActiveProfileId === a.id ? 0 : 1;
    const bManual = state.manualActiveProfileId === b.id ? 0 : 1;
    if (aManual !== bManual) return aManual - bManual;
    if (a.isPreset !== b.isPreset) return a.isPreset ? 1 : -1;
    if (b.delayMinutes !== a.delayMinutes) return b.delayMinutes - a.delayMinutes;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Single shared, deterministic blocking policy state machine used by both
 * Windows desktop and Android native layers.
 *
 * Enforces the agreed focus-aware rules:
 * - Zero-minute delay means NO extra waiting period; it never bypasses an active
 *   focus session or active schedule.
 * - Waiting period expiration alone does not unlock while focus lock or a schedule
 *   is still active.
 * - Explicit manual override bypasses protection for the current active window.
 */
export function evaluateBlockDecision(input: IBlockEvaluationInput): IBlockEvaluationResult {
  const { state, appId, nowMs, focusSessionRunning, activeWait } = input;
  const target = state.selectedApps.find((a) => a.id === appId);

  if (!target) {
    return {
      outcome: 'unblocked',
      appSelected: false,
      appEnabled: false,
      scheduleActive: false,
      focusLockActive: false,
      overrideActive: false,
      waitRemainingMs: 0,
      waitExpired: false,
      activeProfiles: [],
      primaryProfile: null,
      reason: 'not_selected',
      canOverride: false,
      canOpenApp: true,
    };
  }

  if (!target.enabled) {
    return {
      outcome: 'unblocked',
      appSelected: true,
      appEnabled: false,
      scheduleActive: false,
      focusLockActive: false,
      overrideActive: false,
      waitRemainingMs: 0,
      waitExpired: false,
      activeProfiles: [],
      primaryProfile: null,
      reason: 'disabled',
      canOverride: false,
      canOpenApp: true,
    };
  }

  const overrideActive =
    state.manualOverrideUntilMs !== null && state.manualOverrideUntilMs > nowMs;

  if (overrideActive) {
    return {
      outcome: 'unblocked',
      appSelected: true,
      appEnabled: true,
      scheduleActive: false,
      focusLockActive: false,
      overrideActive: true,
      waitRemainingMs: 0,
      waitExpired: false,
      activeProfiles: [],
      primaryProfile: null,
      reason: 'override_active',
      canOverride: false,
      canOpenApp: true,
    };
  }

  const activeProfiles = getActiveProfilesForApp(state, appId, nowMs);
  const primaryProfile = activeProfiles[0] ?? null;
  const scheduleActive = activeProfiles.length > 0;
  const focusLockActive = state.focusLockEnabled && focusSessionRunning;

  const waitRemainingMs = activeWait
    ? Math.max(0, activeWait.expiresAtMs - nowMs)
    : 0;
  const waitExpired = Boolean(activeWait && nowMs >= activeWait.expiresAtMs);

  // If a waiting countdown is actively running (and delay > 0), show waiting state.
  if (activeWait && waitRemainingMs > 0) {
    return {
      outcome: 'waiting',
      appSelected: true,
      appEnabled: true,
      scheduleActive,
      focusLockActive,
      overrideActive: false,
      waitRemainingMs,
      waitExpired: false,
      activeProfiles,
      primaryProfile,
      reason: 'waiting',
      canOverride: true,
      canOpenApp: false,
    };
  }

  // Waiting expired (or 0-minute delay): still remain locked if ANY condition is active.
  if (scheduleActive || focusLockActive) {
    const reason =
      scheduleActive && focusLockActive
        ? 'both_active'
        : focusLockActive
          ? 'focus_active'
          : 'schedule_active';
    return {
      outcome: 'locked',
      appSelected: true,
      appEnabled: true,
      scheduleActive,
      focusLockActive,
      overrideActive: false,
      waitRemainingMs: 0,
      waitExpired,
      activeProfiles,
      primaryProfile,
      reason,
      canOverride: true,
      canOpenApp: false,
    };
  }

  // Neither schedule nor focus lock is active.
  if (waitExpired) {
    return {
      outcome: 'eligible_to_open',
      appSelected: true,
      appEnabled: true,
      scheduleActive: false,
      focusLockActive: false,
      overrideActive: false,
      waitRemainingMs: 0,
      waitExpired: true,
      activeProfiles: [],
      primaryProfile: null,
      reason: 'eligible_to_open',
      canOverride: false,
      canOpenApp: true,
    };
  }

  return {
    outcome: 'unblocked',
    appSelected: true,
    appEnabled: true,
    scheduleActive: false,
    focusLockActive: false,
    overrideActive: false,
    waitRemainingMs: 0,
    waitExpired: false,
    activeProfiles: [],
    primaryProfile: null,
    reason: 'no_active_condition',
    canOverride: false,
    canOpenApp: true,
  };
}

/**
 * Safely validates whether a Windows app candidate can be selected for blocking.
 * Thermometer itself and essential OS/security processes are always rejected.
 */
export function canSelectWindowsApp(processOrExe: string): boolean {
  const base = processOrExe.split(/[\\/]/).pop() ?? processOrExe;
  const normalized = normalizeProcessName(base);
  if (!normalized) return false;
  return !isProtectedProcess(normalized);
}

/**
 * Deduplicates discovered/selected apps by normalized platform identifier.
 */
export function deduplicateApps<T extends { platform: 'windows' | 'linux' | 'android'; identifier: string }>(
  apps: readonly T[],
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const app of apps) {
    const key = `${app.platform}:${app.identifier.trim().toLowerCase()}`;
    if (!app.identifier.trim() || seen.has(key)) continue;
    seen.add(key);
    out.push(app);
  }
  return out;
}

/**
 * Calculates an illustrative focus-time equivalence from real measured usage
 * using the user's own configured focus duration.
 */
export function computeFocusEquivalence(
  totalUsageMs: number,
  focusDurationMinutes: number,
): {
  totalMinutes: number;
  focusBlockMinutes: number;
  equivalentBlocks: number;
  label: string;
} {
  const safeUsageMs = Math.max(0, totalUsageMs);
  const blockMins = Math.max(1, Math.round(focusDurationMinutes || 25));
  const totalMinutes = Math.round(safeUsageMs / 60_000);
  const equivalentBlocks = Math.floor(totalMinutes / blockMins);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const durationLabel =
    hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  return {
    totalMinutes,
    focusBlockMinutes: blockMins,
    equivalentBlocks,
    label:
      equivalentBlocks > 0
        ? `${durationLabel} equals roughly ${equivalentBlocks} ${blockMins}-minute focus block${equivalentBlocks === 1 ? '' : 's'}`
        : `${durationLabel} logged in selected apps`,
  };
}

/**
 * Aggregates blocker events and usage entries over a specified dateKey set.
 */
export function summarizeBlockerAnalytics(params: {
  state: IBlockerState;
  dateKeys: readonly string[];
  focusDurationMinutes: number;
  completedFocusSessions: number;
}): {
  totalUsageMs: number;
  perApp: Array<{ appId: string; appName: string; category: BlockerCategory; foregroundMs: number }>;
  byCategory: Array<{ category: BlockerCategory; foregroundMs: number }>;
  attempts: number;
  waitsCompleted: number;
  overrides: number;
  protectedMs: number;
  completedFocusSessions: number;
  incompleteMeasurements: boolean;
  equivalence: ReturnType<typeof computeFocusEquivalence>;
} {
  const { state, dateKeys, focusDurationMinutes, completedFocusSessions } = params;
  const allowedDates = new Set(dateKeys);

  let totalUsageMs = 0;
  let incompleteMeasurements = false;
  const appMap = new Map<string, { appId: string; appName: string; category: BlockerCategory; foregroundMs: number }>();
  const catMap = new Map<BlockerCategory, number>();

  for (const entry of state.usage) {
    if (!allowedDates.has(entry.dateKey)) continue;
    totalUsageMs += Math.max(0, entry.foregroundMs);
    if (!entry.complete) incompleteMeasurements = true;

    const prevApp = appMap.get(entry.appId);
    if (prevApp) {
      prevApp.foregroundMs += Math.max(0, entry.foregroundMs);
    } else {
      appMap.set(entry.appId, {
        appId: entry.appId,
        appName: entry.appName,
        category: entry.category,
        foregroundMs: Math.max(0, entry.foregroundMs),
      });
    }

    catMap.set(entry.category, (catMap.get(entry.category) ?? 0) + Math.max(0, entry.foregroundMs));
  }

  let attempts = 0;
  let waitsCompleted = 0;
  let overrides = 0;
  for (const event of state.events) {
    const dt = new Date(event.timestampMs);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    if (!allowedDates.has(key)) continue;
    if (event.type === 'attempt') attempts += 1;
    if (event.type === 'wait_completed') waitsCompleted += 1;
    if (event.type === 'override') overrides += 1;
  }

  let protectedMs = 0;
  for (const session of state.protectionSessions) {
    const dt = new Date(session.startedAtMs);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    if (!allowedDates.has(key)) continue;
    protectedMs += Math.max(0, session.durationMs);
  }

  return {
    totalUsageMs,
    perApp: Array.from(appMap.values()).sort((a, b) => b.foregroundMs - a.foregroundMs),
    byCategory: Array.from(catMap.entries())
      .map(([category, foregroundMs]) => ({ category, foregroundMs }))
      .sort((a, b) => b.foregroundMs - a.foregroundMs),
    attempts,
    waitsCompleted,
    overrides,
    protectedMs,
    completedFocusSessions,
    incompleteMeasurements,
    equivalence: computeFocusEquivalence(totalUsageMs, focusDurationMinutes),
  };
}

/**
 * Computes the default end time for a balanced manual override (15 minutes or end of active schedule,
 * whichever makes sense; never silently permanent).
 */
export function computeOverrideUntilMs(nowMs: number, durationMinutes = 15): number {
  return nowMs + Math.max(1, durationMinutes) * 60_000;
}

/**
 * Exact discrete stops for the blocked-app waiting delay slider across all platforms.
 * Zero means "Use now" (no extra wait, never bypasses active Focus Lock or schedules).
 */
export const WAIT_DELAY_STOPS = [0, 5, 10, 15, 20, 30, 40, 50, 60, 80, 100] as const;
export type WaitDelayStop = (typeof WAIT_DELAY_STOPS)[number];

export function formatWaitDelayLabel(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  return safe === 0 ? 'Use now' : `${safe} min`;
}

export function snapWaitDelayToStop(minutes: number): WaitDelayStop {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  let nearest: WaitDelayStop = WAIT_DELAY_STOPS[0];
  let bestDiff = Math.abs(minutes - nearest);
  for (const stop of WAIT_DELAY_STOPS) {
    const diff = Math.abs(minutes - stop);
    if (diff < bestDiff) {
      bestDiff = diff;
      nearest = stop;
    }
  }
  return nearest;
}

export type ProtectionRuntimeStatus =
  | 'permissions_missing'
  | 'monitoring_not_started'
  | 'starting'
  | 'active'
  | 'interrupted'
  | 'enforcement_unavailable'
  | 'protection_active'
  | 'paused_overridden';

export function deriveProtectionStatus(params: {
  platform: BlockerPlatform;
  usageGranted: boolean;
  overlayGranted: boolean;
  monitorRunning: boolean;
  protectionRequested: boolean;
  overrideActive: boolean;
  monitorStarting?: boolean;
  monitorInterrupted?: boolean;
}): ProtectionRuntimeStatus {
  if (params.platform === 'web') return 'enforcement_unavailable';
  if (params.overrideActive) return 'paused_overridden';
  if (params.platform === 'android' && (!params.usageGranted || !params.overlayGranted)) {
    return 'permissions_missing';
  }
  if (params.monitorStarting) return 'starting';
  if (params.protectionRequested && !params.monitorRunning && params.monitorInterrupted) {
    return 'interrupted';
  }
  if (params.protectionRequested && params.monitorRunning) {
    return 'protection_active';
  }
  if (params.monitorRunning) {
    return 'active';
  }
  return 'monitoring_not_started';
}

export const PROTECTION_STATUS_LABELS: Record<ProtectionRuntimeStatus, string> = {
  permissions_missing: 'Permissions missing',
  monitoring_not_started: 'Monitoring not started',
  starting: 'Starting monitor…',
  active: 'Monitor running (standby)',
  interrupted: 'Monitoring interrupted',
  enforcement_unavailable: 'Enforcement unavailable in browser',
  protection_active: 'Protection active',
  paused_overridden: 'Protection paused (override)',
};

export function sanitizeBlockerState(raw: unknown): IBlockerState {
  if (!raw || typeof raw !== 'object') return createEmptyBlockerState();
  const obj = raw as Partial<IBlockerState>;
  return {
    version: 1,
    selectedApps: Array.isArray(obj.selectedApps) ? deduplicateApps(obj.selectedApps) : [],
    profiles:
      Array.isArray(obj.profiles) && obj.profiles.length > 0
        ? obj.profiles
        : createDefaultProfiles(),
    events: Array.isArray(obj.events) ? obj.events.slice(-1000) : [],
    usage: Array.isArray(obj.usage) ? obj.usage.slice(-5000) : [],
    protectionSessions: Array.isArray(obj.protectionSessions)
      ? obj.protectionSessions.slice(-500)
      : [],
    focusLockEnabled: typeof obj.focusLockEnabled === 'boolean' ? obj.focusLockEnabled : true,
    defaultDelayMinutes:
      typeof obj.defaultDelayMinutes === 'number' && Number.isFinite(obj.defaultDelayMinutes)
        ? snapWaitDelayToStop(obj.defaultDelayMinutes)
        : 5,
    manualOverrideUntilMs:
      typeof obj.manualOverrideUntilMs === 'number' ? obj.manualOverrideUntilMs : null,
    manualActiveProfileId:
      typeof obj.manualActiveProfileId === 'string' ? obj.manualActiveProfileId : null,
    autoStartEnabled: Boolean(obj.autoStartEnabled),
    onboardingDismissed: Boolean(obj.onboardingDismissed),
  };
}

export function createStableId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
