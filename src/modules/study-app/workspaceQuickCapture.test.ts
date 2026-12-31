import { describe, expect, it } from 'vitest';
import {
  summarizeSessionsByWorkspace,
  validateAppPath,
  validateWebsiteUrl,
} from './engine/workspace';
import type { IFocusSessionRecord } from './types/domain';

describe('Advanced Focus Workspace engine', () => {
  it('validates website URLs strictly for HTTP/HTTPS', () => {
    expect(validateWebsiteUrl('https://docs.example.com').ok).toBe(true);
    expect(validateWebsiteUrl('http://localhost:3000').ok).toBe(true);
    expect(validateWebsiteUrl('javascript:alert(1)').ok).toBe(false);
    expect(validateWebsiteUrl('not-a-url').ok).toBe(false);
  });

  it('rejects shell injection characters in Windows app paths', () => {
    expect(validateAppPath('C:\\Program Files\\App\\app.exe').ok).toBe(true);
    expect(validateAppPath('app.exe && del *.*').ok).toBe(false);
    expect(validateAppPath('app.exe; whoami').ok).toBe(false);
  });

  it('aggregates workspace focus totals while excluding breaks', () => {
    const sessions: IFocusSessionRecord[] = [
      {
        id: 'ws_s1',
        kind: 'focus',
        subject: 'Coding',
        task: 'API work',
        startedAtMs: 0,
        endedAtMs: 50 * 60_000,
        durationMs: 50 * 60_000,
        plannedDurationMs: 50 * 60_000,
        status: 'completed',
        linkedTaskId: null,
        workspaceId: 'ws_1',
        workspaceName: 'Programming',
      },
      {
        id: 'ws_b1',
        kind: 'short-break',
        subject: 'Coding',
        task: 'Break',
        startedAtMs: 50 * 60_000,
        endedAtMs: 60 * 60_000,
        durationMs: 10 * 60_000,
        plannedDurationMs: 10 * 60_000,
        status: 'completed',
        linkedTaskId: null,
        workspaceId: 'ws_1',
        workspaceName: 'Programming',
      },
    ];

    const summary = summarizeSessionsByWorkspace(sessions);
    expect(summary).toHaveLength(1);
    expect(summary[0]?.workspaceName).toBe('Programming');
    expect(summary[0]?.focusMinutes).toBe(50);
    expect(summary[0]?.completedSessions).toBe(1);
  });
});
