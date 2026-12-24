import type { IScheduleTask } from '../types/domain';
import type { ITaskNotificationPayload } from '@/shared/platform/desktop';

const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

/**
 * Essential Windows processes, shells, and security software that Thermometer
 * must NEVER monitor, warn against, or attempt to close.
 */
export const PROTECTED_WINDOWS_PROCESSES = new Set([
  'system',
  'idle',
  'smss',
  'csrss',
  'wininit',
  'services',
  'lsass',
  'svchost',
  'winlogon',
  'explorer',
  'dwm',
  'fontdrvhost',
  'sihost',
  'taskhostw',
  'conhost',
  'runtimebroker',
  'searchhost',
  'startmenuexperiencehost',
  'shellexperiencehost',
  'audiodg',
  'spoolsv',
  'msmpeng',
  'nissrv',
  'securityhealthservice',
  'smartscreen',
  'wdfilter',
  'defender',
  'thermometer',
  'webview2',
  'msedgewebview2',
]);

/**
 * Normalizes a user-supplied URL or hostname into a clean lowercase apex/subdomain.
 * Returns null for invalid inputs, localhost, or IP addresses.
 */
export function normalizeDomain(raw: string): string | null {
  let value = raw.trim().toLowerCase();
  if (!value) return null;

  // Strip scheme, path, query, fragment, and optional port.
  value = value.replace(/^https?:\/\//i, '');
  value = value.split(/[/?#]/)[0] ?? '';
  value = value.replace(/:\d+$/, '');
  value = value.replace(/\.+$/, '');

  // Strip leading wildcard or www. prefix for consistent root handling.
  value = value.replace(/^\*\./, '');
  value = value.replace(/^www\./, '');

  if (!value || value === 'localhost' || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)) {
    return null;
  }
  if (!DOMAIN_RE.test(value)) return null;
  return value;
}

/**
 * Computes effective hosts entries from blocklist minus allowlist.
 * Adds both apex (`example.com`) and `www.example.com` variants while ensuring
 * allowlisted domains (and their subdomains) are never blocked.
 */
export function computeEffectiveBlockedDomains(
  blocklist: readonly string[],
  allowlist: readonly string[],
): string[] {
  const allowed = new Set(
    allowlist.map(normalizeDomain).filter((d): d is string => d !== null),
  );

  const isAllowed = (domain: string): boolean => {
    for (const a of allowed) {
      if (domain === a || domain.endsWith(`.${a}`)) return true;
    }
    return false;
  };

  const out = new Set<string>();
  for (const raw of blocklist) {
    const clean = normalizeDomain(raw);
    if (!clean || isAllowed(clean)) continue;
    out.add(clean);
    const www = `www.${clean}`;
    if (!isAllowed(www)) {
      out.add(www);
    }
  }
  return Array.from(out).sort();
}

export function normalizeProcessName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\.exe$/i, '');
}

export function isProtectedProcess(raw: string): boolean {
  const normalized = normalizeProcessName(raw);
  if (!normalized) return true;
  return PROTECTED_WINDOWS_PROCESSES.has(normalized);
}

/**
 * Calculates the exact local-timezone reminder timestamp (epoch ms) for a scheduled task,
 * accurately handling reminders whose lead time crosses midnight (e.g., 00:05 - 15m = 23:50 previous day).
 */
export function computeTaskReminderMs(task: Pick<IScheduleTask, 'date' | 'time' | 'reminderMinutesBefore'>): number | null {
  const dParts = task.date.split('-').map(Number);
  const tParts = task.time.split(':').map(Number);
  const y = dParts[0];
  const m = dParts[1];
  const d = dParts[2];
  const hh = tParts[0];
  const mm = tParts[1];
  if (
    !y ||
    !m ||
    !d ||
    hh === undefined ||
    mm === undefined ||
    Number.isNaN(y) ||
    Number.isNaN(m) ||
    Number.isNaN(d) ||
    Number.isNaN(hh) ||
    Number.isNaN(mm)
  ) {
    return null;
  }
  const scheduledLocal = new Date(y, m - 1, d, hh, mm, 0, 0);
  return scheduledLocal.getTime() - Math.max(0, task.reminderMinutesBefore) * 60_000;
}

/**
 * Builds native Windows scheduled notification payloads for future uncompleted tasks.
 */
export function buildNativeNotificationPayloads(
  tasks: readonly IScheduleTask[],
  nowMs: number = Date.now(),
): ITaskNotificationPayload[] {
  const payloads: ITaskNotificationPayload[] = [];
  for (const task of tasks) {
    if (task.completed || !task.reminderEnabled) continue;
    const triggerMs = computeTaskReminderMs(task);
    if (triggerMs === null || triggerMs <= nowMs + 2_000) continue;
    payloads.push({
      taskId: task.id,
      title: task.title,
      subject: task.subject,
      date: task.date,
      time: task.time,
      triggerIso: new Date(triggerMs).toISOString(),
    });
  }
  return payloads;
}
