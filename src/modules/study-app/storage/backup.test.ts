import { describe, expect, it } from 'vitest';
import {
  createBackupPayload,
  parseAndValidateBackup,
  planBackupImport,
  serializeBackup,
} from './backup';
import { DEFAULT_SETTINGS, type IFocusSessionRecord, type IScheduleTask } from '../types/domain';

const SESSION_1: IFocusSessionRecord = {
  id: 'ses-1',
  kind: 'focus',
  subject: 'Chemistry',
  task: 'Equilibrium',
  startedAtMs: 1_700_000_000_000,
  endedAtMs: 1_700_003_000_000,
  durationMs: 3_000_000,
  plannedDurationMs: 3_000_000,
  status: 'completed',
  linkedTaskId: null,
};

const TASK_1: IScheduleTask = {
  id: 'tsk-1',
  title: 'Review problems',
  subject: 'Chemistry',
  date: '2026-12-22',
  time: '09:30',
  durationMinutes: 45,
  completed: false,
  reminderEnabled: true,
  reminderMinutesBefore: 10,
  createdAtMs: 1_700_000_000_000,
  updatedAtMs: 1_700_000_000_000,
};

describe('backup export, validation, and import planning', () => {
  it('round-trips a valid versioned JSON backup cleanly', () => {
    const payload = createBackupPayload({
      sessions: [SESSION_1],
      tasks: [TASK_1],
      settings: DEFAULT_SETTINGS,
    });
    const parsed = parseAndValidateBackup(serializeBackup(payload));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.sessions).toHaveLength(1);
      expect(parsed.payload.tasks).toHaveLength(1);
      expect(parsed.payload.schemaVersion).toBe(1);
    }
  });

  it('rejects invalid JSON, wrong app id, wrong version, and malformed items', () => {
    expect(parseAndValidateBackup('')).toMatchObject({ ok: false });
    expect(parseAndValidateBackup('{not-json')).toMatchObject({ ok: false });
    expect(parseAndValidateBackup(JSON.stringify({ app: 'other', schemaVersion: 1 }))).toMatchObject({
      ok: false,
    });
    expect(
      parseAndValidateBackup(
        JSON.stringify({ app: 'thermometer', schemaVersion: 99, sessions: [], tasks: [] }),
      ),
    ).toMatchObject({ ok: false });
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          app: 'thermometer',
          schemaVersion: 1,
          sessions: [],
          tasks: [{ id: 'bad', title: 'X', subject: 'Y', date: '22-12-2026', time: '09:00', durationMinutes: 30 }],
        }),
      ),
    ).toMatchObject({ ok: false });
  });

  it('plans merge vs replace imports transparently', () => {
    const incoming = createBackupPayload({
      sessions: [SESSION_1, { ...SESSION_1, id: 'ses-2' }],
      tasks: [{ ...TASK_1, id: 'tsk-2', title: 'New task' }],
      settings: { ...DEFAULT_SETTINGS, focusDurationMinutes: 40 },
    });

    const merged = planBackupImport({
      existingSessions: [SESSION_1],
      existingTasks: [TASK_1],
      existingSettings: DEFAULT_SETTINGS,
      incoming,
      mode: 'merge',
    });
    expect(merged.sessions).toHaveLength(2);
    expect(merged.tasks).toHaveLength(2);
    expect(merged.summary.sessionsAdded).toBe(1);
    expect(merged.summary.sessionsUpdated).toBe(1);
    expect(merged.summary.tasksAdded).toBe(1);
    // Merge preserves existing settings unless explicitly overwritten
    expect(merged.settings.focusDurationMinutes).toBe(DEFAULT_SETTINGS.focusDurationMinutes);

    const mergedWithSettings = planBackupImport({
      existingSessions: [SESSION_1],
      existingTasks: [TASK_1],
      existingSettings: DEFAULT_SETTINGS,
      incoming,
      mode: 'merge',
      overwriteSettings: true,
    });
    expect(mergedWithSettings.settings.focusDurationMinutes).toBe(40);

    const replaced = planBackupImport({
      existingSessions: [{ ...SESSION_1, id: 'old-only' }],
      existingTasks: [TASK_1],
      existingSettings: DEFAULT_SETTINGS,
      incoming,
      mode: 'replace',
    });
    expect(replaced.sessions).toHaveLength(2);
    expect(replaced.tasks).toHaveLength(1);
    expect(replaced.settings.focusDurationMinutes).toBe(40);
    expect(replaced.summary.mode).toBe('replace');
  });

  it('rejects impossible dates/times, inverted timestamps, boolean strings, unbounded durations, and duplicate IDs', () => {
    const base = { app: 'thermometer', schemaVersion: 1 };

    // Impossible calendar date
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [],
          tasks: [{ ...TASK_1, date: '2026-02-30' }],
        }),
      ),
    ).toMatchObject({ ok: false });

    // Impossible clock time
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [],
          tasks: [{ ...TASK_1, time: '25:00' }],
        }),
      ),
    ).toMatchObject({ ok: false });

    // String boolean coercion rejected
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [],
          tasks: [{ ...TASK_1, completed: 'false' }],
        }),
      ),
    ).toMatchObject({ ok: false });

    // Duration out of bounds
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [],
          tasks: [{ ...TASK_1, durationMinutes: 300 }],
        }),
      ),
    ).toMatchObject({ ok: false });

    // Inverted session timestamps and zero startedAtMs
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [{ ...SESSION_1, startedAtMs: SESSION_1.endedAtMs + 1000 }],
          tasks: [],
        }),
      ),
    ).toMatchObject({ ok: false });
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [{ ...SESSION_1, startedAtMs: 0 }],
          tasks: [],
        }),
      ),
    ).toMatchObject({ ok: false });

    // Duplicate IDs inside one file
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [SESSION_1, SESSION_1],
          tasks: [],
        }),
      ),
    ).toMatchObject({ ok: false });
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          ...base,
          sessions: [],
          tasks: [TASK_1, TASK_1],
        }),
      ),
    ).toMatchObject({ ok: false });

    // Missing settings reports hasSettings: false and missing updatedAtMs defaults to 0
    const missingMeta = parseAndValidateBackup(
      JSON.stringify({
        ...base,
        sessions: [],
        tasks: [{ id: 'tsk-old', title: 'Old', subject: 'Math', date: '2026-12-22', time: '09:00', durationMinutes: 30 }],
      }),
    );
    expect(missingMeta.ok).toBe(true);
    if (missingMeta.ok) {
      expect(missingMeta.hasSettings).toBe(false);
      expect(missingMeta.payload.tasks[0]?.updatedAtMs).toBe(0);
    }
  });
});
