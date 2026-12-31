import { describe, expect, it } from 'vitest';
import {
  buildDayTimeline,
  buildMonthTimeline,
  buildWeekTimeline,
  splitRecordAcrossDays,
} from './engine/timeline';
import {
  buildTogetherSessionRecord,
  canJoinRoom,
  createTogetherRoom,
  validateChatMessage,
  validateRoomCodeFormat,
} from './engine/together';
import type { IFocusSessionRecord } from './types/domain';

describe('Focus Timeline engine', () => {
  it('splits a session spanning midnight cleanly into two local days', () => {
    const start = new Date(2026, 11, 28, 23, 30, 0).getTime();
    const end = new Date(2026, 11, 29, 0, 30, 0).getTime();
    const rec: IFocusSessionRecord = {
      id: 'midnight_1',
      kind: 'focus',
      subject: 'Physics',
      task: 'Late study',
      startedAtMs: start,
      endedAtMs: end,
      durationMs: end - start,
      plannedDurationMs: end - start,
      status: 'completed',
      linkedTaskId: null,
    };

    const segments = splitRecordAcrossDays(rec);
    expect(segments).toHaveLength(2);
    expect(segments[0]?.dateKey).toBe('2026-12-28');
    expect(segments[1]?.dateKey).toBe('2026-12-29');
    expect(segments[0]?.spansMidnight).toBe(true);
  });

  it('separates focus and break totals and leaves empty days at zero', () => {
    const t1 = new Date(2026, 11, 28, 10, 0, 0).getTime();
    const t2 = new Date(2026, 11, 28, 10, 30, 0).getTime();
    const sessions: IFocusSessionRecord[] = [
      {
        id: 'f1',
        kind: 'focus',
        subject: 'Math',
        task: '',
        startedAtMs: t1,
        endedAtMs: t2,
        durationMs: 30 * 60_000,
        plannedDurationMs: 30 * 60_000,
        status: 'completed',
        linkedTaskId: null,
      },
      {
        id: 'b1',
        kind: 'short-break',
        subject: '',
        task: '',
        startedAtMs: t2,
        endedAtMs: t2 + 5 * 60_000,
        durationMs: 5 * 60_000,
        plannedDurationMs: 5 * 60_000,
        status: 'completed',
        linkedTaskId: null,
      },
    ];

    const day = buildDayTimeline(sessions, '2026-12-28');
    expect(day.focusMinutes).toBe(30);
    expect(day.breakMinutes).toBe(5);

    const emptyDay = buildDayTimeline(sessions, '2026-12-27');
    expect(emptyDay.focusMinutes).toBe(0);
    expect(emptyDay.segments).toHaveLength(0);

    const week = buildWeekTimeline(sessions, '2026-12-28');
    expect(week.days).toHaveLength(7);
    expect(week.totalFocusMinutes).toBe(30);

    const month = buildMonthTimeline(sessions, '2026-12-28');
    expect(month.days).toHaveLength(31);
    expect(month.totalFocusMinutes).toBe(30);
  });
});

describe('Focus Together engine', () => {
  it('validates room codes, capacity limits, and expiry', () => {
    const room = createTogetherRoom({
      creatorId: 'host',
      creatorName: 'Ayush',
      settings: { name: 'Library Room', maxParticipants: 2 },
      nowMs: 1_000,
    });
    expect(validateRoomCodeFormat(room.code)).toBe(true);
    expect(canJoinRoom(room, room.code, 2_000).ok).toBe(true);
    expect(canJoinRoom(room, 'INVALID', 2_000).ok).toBe(false);
    expect(canJoinRoom(room, room.code, room.expiresAtMs + 1).ok).toBe(false);

    // Fill capacity to 2
    room.participants.push({
      id: 'p2',
      displayName: 'Sam',
      isCreator: false,
      micOn: false,
      cameraOn: false,
      screenSharing: false,
      focusStatus: 'idle',
      joinedAtMs: 2_000,
    });
    expect(canJoinRoom(room, room.code, 3_000).ok).toBe(false);
  });

  it('credits late joiners only with their actual overlap duration', () => {
    const room = createTogetherRoom({
      creatorId: 'host',
      creatorName: 'Ayush',
      settings: { name: 'Deep Work', maxParticipants: 4 },
      nowMs: 0,
    });
    const timer = {
      sessionId: 'sess_1',
      roomId: room.id,
      kind: 'focus' as const,
      durationMs: 50 * 60_000,
      startedAtMs: 0,
      endsAtMs: 50 * 60_000,
      state: 'running' as const,
      initiatedBy: 'host',
    };
    const record = buildTogetherSessionRecord({
      room,
      timer,
      participantJoinedAtMs: 10 * 60_000,
      endedAtMs: 50 * 60_000,
      completed: true,
    });
    expect(record.durationMs).toBe(40 * 60_000);
    expect(record.source).toBe('together');
    expect(record.roomName).toBe('Deep Work');
  });

  it('validates chat message length and rejects empty messages', () => {
    expect(validateChatMessage('   ').ok).toBe(false);
    expect(validateChatMessage('a'.repeat(501)).ok).toBe(false);
    expect(validateChatMessage('Ready for a 25m block?').ok).toBe(true);
  });
});
