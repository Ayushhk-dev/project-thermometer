import { describe, expect, it } from 'vitest';
import {
  buildNativeNotificationPayloads,
  computeEffectiveBlockedDomains,
  computeTaskReminderMs,
  isProtectedProcess,
  normalizeDomain,
  normalizeProcessName,
} from './blocker';
import type { IScheduleTask } from '../types/domain';

describe('distraction blocker and native reminder helpers', () => {
  it('normalizes URLs, subdomains, wildcards, and rejects invalid/local hosts', () => {
    expect(normalizeDomain('https://www.YouTube.com/shorts/abc')).toBe('youtube.com');
    expect(normalizeDomain('*.reddit.com')).toBe('reddit.com');
    expect(normalizeDomain('news.ycombinator.com:443')).toBe('news.ycombinator.com');
    expect(normalizeDomain('localhost')).toBeNull();
    expect(normalizeDomain('127.0.0.1')).toBeNull();
    expect(normalizeDomain('not a domain')).toBeNull();
  });

  it('expands apex + www variants and honors allowlist precedence', () => {
    const blocked = computeEffectiveBlockedDomains(
      ['youtube.com', 'reddit.com', 'docs.example.com'],
      ['docs.example.com', 'example.com'],
    );
    expect(blocked).toEqual(['reddit.com', 'www.reddit.com', 'www.youtube.com', 'youtube.com']);
  });

  it('protects essential Windows and security processes from blocking', () => {
    expect(normalizeProcessName('Discord.exe')).toBe('discord');
    expect(isProtectedProcess('explorer.exe')).toBe(true);
    expect(isProtectedProcess('MsMpEng.exe')).toBe(true);
    expect(isProtectedProcess('Thermometer.exe')).toBe(true);
    expect(isProtectedProcess('discord.exe')).toBe(false);
    expect(isProtectedProcess('steam')).toBe(false);
  });

  it('calculates cross-midnight local reminder timestamps accurately', () => {
    const triggerMs = computeTaskReminderMs({
      date: '2026-12-25',
      time: '00:05',
      reminderMinutesBefore: 15,
    });
    expect(triggerMs).not.toBeNull();
    const dt = new Date(triggerMs!);
    expect(dt.getFullYear()).toBe(2026);
    expect(dt.getMonth()).toBe(11);
    expect(dt.getDate()).toBe(24);
    expect(dt.getHours()).toBe(23);
    expect(dt.getMinutes()).toBe(50);
  });

  it('filters completed, disabled, and past tasks when building native reminder payloads', () => {
    const now = new Date(2026, 11, 24, 10, 0, 0).getTime();
    const tasks: IScheduleTask[] = [
      {
        id: 'future-1',
        title: 'Linear algebra',
        subject: 'Math',
        date: '2026-12-25',
        time: '09:00',
        durationMinutes: 50,
        completed: false,
        reminderEnabled: true,
        reminderMinutesBefore: 10,
        createdAtMs: now,
        updatedAtMs: now,
      },
      {
        id: 'done-1',
        title: 'Completed task',
        subject: 'Math',
        date: '2026-12-25',
        time: '12:00',
        durationMinutes: 50,
        completed: true,
        reminderEnabled: true,
        reminderMinutesBefore: 10,
        createdAtMs: now,
        updatedAtMs: now,
      },
      {
        id: 'past-1',
        title: 'Old task',
        subject: 'Physics',
        date: '2026-12-24',
        time: '08:00',
        durationMinutes: 50,
        completed: false,
        reminderEnabled: true,
        reminderMinutesBefore: 10,
        createdAtMs: now,
        updatedAtMs: now,
      },
    ];
    const payloads = buildNativeNotificationPayloads(tasks, now);
    expect(payloads).toHaveLength(1);
    expect(payloads[0]?.taskId).toBe('future-1');
  });
});
