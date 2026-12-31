/**
 * Local-first Advanced Focus Workspace model, validation helpers, and
 * workspace analytics aggregator reusing existing IFocusSessionRecord history.
 */
import type { IFocusSessionRecord, NoiseChannelId, ThemeId } from '../types/domain';

export type WorkspaceBreakMode = 'automatic' | 'manual';
export type WorkspaceLaunchMode = 'ask' | 'auto-start';

export interface IWorkspaceSchedule {
  enabled: boolean;
  /** 0 = Sun ... 6 = Sat */
  daysOfWeek: number[];
  /** HH:MM local time */
  time: string;
}

export interface IWorkspaceAppRef {
  id: string;
  name: string;
  path: string;
}

export interface IWorkspaceWebsiteRef {
  id: string;
  label: string;
  url: string;
}

export interface IWorkspaceDefinition {
  id: string;
  name: string;
  icon: string;
  taskId: string;
  taskTitleSnapshot: string;
  focusDurationMinutes: number;
  breakMode: WorkspaceBreakMode;
  breakDurationMinutes: number;
  breakKind: 'short' | 'long';
  themeId: ThemeId;
  audioChannel: NoiseChannelId | null;
  applications: IWorkspaceAppRef[];
  websites: IWorkspaceWebsiteRef[];
  schedule: IWorkspaceSchedule;
  launchMode: WorkspaceLaunchMode;
  /** Reserved for future Distraction Blocker profile association. */
  blockerProfileId: string | null;
  createdAtMs: number;
  updatedAtMs: number;
  lastUsedAtMs: number | null;
}

export const WORKSPACES_STORAGE_KEY = 'thermometer_workspaces_v1';
export const ACTIVE_WORKSPACE_KEY = 'thermometer_active_workspace_id_v1';
export const WORKSPACE_ICONS = ['💻', '📚', '📐', '🎨', '🧠', '✍️', '🔬', '🎧'] as const;

export function validateWebsiteUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Enter a website URL.' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Only http:// and https:// URLs are allowed.' };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: 'Enter a valid URL starting with https:// or http://.' };
  }
}

export function validateAppPath(raw: string): { ok: true; path: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Enter an application path.' };
  // Reject shell injection metacharacters so only plain executable paths are stored.
  if (/[;&|`$<>]/.test(trimmed)) {
    return { ok: false, error: 'Invalid characters in application path.' };
  }
  return { ok: true, path: trimmed };
}

export function loadWorkspaces(): IWorkspaceDefinition[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WORKSPACES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWorkspaces(list: IWorkspaceDefinition[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORKSPACES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function loadActiveWorkspaceId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ACTIVE_WORKSPACE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveWorkspaceId(id: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (id) window.localStorage.setItem(ACTIVE_WORKSPACE_KEY, id);
    else window.localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function summarizeSessionsByWorkspace(sessions: IFocusSessionRecord[]) {
  const map = new Map<
    string,
    {
      workspaceId: string;
      workspaceName: string;
      focusMinutes: number;
      completedSessions: number;
      interruptedSessions: number;
    }
  >();

  for (const s of sessions) {
    if (!s.workspaceId || s.kind !== 'focus') continue;
    const existing = map.get(s.workspaceId) ?? {
      workspaceId: s.workspaceId,
      workspaceName: s.workspaceName || 'Workspace',
      focusMinutes: 0,
      completedSessions: 0,
      interruptedSessions: 0,
    };
    existing.focusMinutes += Math.round(s.durationMs / 60_000);
    if (s.status === 'completed') existing.completedSessions += 1;
    else existing.interruptedSessions += 1;
    map.set(s.workspaceId, existing);
  }

  return Array.from(map.values()).sort((a, b) => b.focusMinutes - a.focusMinutes);
}
