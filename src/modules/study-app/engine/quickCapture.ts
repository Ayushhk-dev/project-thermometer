/**
 * Local-first Quick Capture models for Notes and Reminders.
 *
 * Tasks intentionally reuse Thermometer's existing Schedule task store
 * (useStudyStore().addTask) so there is never a duplicate task database.
 */

export interface IQuickNote {
  id: string;
  title: string;
  content: string;
  category: string;
  workspaceId: string | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface IQuickReminder {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  category: string;
  linkedTaskId: string | null;
  workspaceId: string | null;
  completed: boolean;
  createdAtMs: number;
}

export const NOTES_STORAGE_KEY = 'thermometer_notes_v1';
export const REMINDERS_STORAGE_KEY = 'thermometer_reminders_v1';
export const QUICK_CAPTURE_SHORTCUT_KEY = 'thermometer_qc_shortcut_v1';
export const DEFAULT_QUICK_CAPTURE_SHORTCUT = 'Ctrl+Shift+Space';

export function loadQuickNotes(): IQuickNote[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQuickNotes(notes: IQuickNote[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function loadQuickReminders(): IQuickReminder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQuickReminders(reminders: IQuickReminder[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function loadQuickCaptureShortcut(): string {
  if (typeof window === 'undefined') return DEFAULT_QUICK_CAPTURE_SHORTCUT;
  try {
    return window.localStorage.getItem(QUICK_CAPTURE_SHORTCUT_KEY) || DEFAULT_QUICK_CAPTURE_SHORTCUT;
  } catch {
    return DEFAULT_QUICK_CAPTURE_SHORTCUT;
  }
}

export function saveQuickCaptureShortcut(shortcut: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUICK_CAPTURE_SHORTCUT_KEY, shortcut.trim() || DEFAULT_QUICK_CAPTURE_SHORTCUT);
  } catch {
    // Ignore storage quota errors cleanly.
  }
}
