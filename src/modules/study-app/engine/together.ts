/**
 * Focus Together room model, code validation, capacity enforcement,
 * authoritative shared timer calculations, and individual participation tracking.
 */
import type { IFocusSessionRecord, TimerKind } from '../types/domain';

export const ROOM_CODE_RE = /^TM-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
export const MAX_CHAT_LENGTH = 500;
export const ROOM_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
export const ROOM_CAPACITY_OPTIONS = [2, 4, 6, 8] as const;

export interface ITogetherRoomSettings {
  name: string;
  maxParticipants: number;
  isPrivate: boolean;
  allowVoice: boolean;
  allowVideo: boolean;
  allowScreenShare: boolean;
}

export interface ITogetherParticipant {
  id: string;
  displayName: string;
  isCreator: boolean;
  micOn: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  focusStatus: 'focusing' | 'break' | 'idle';
  joinedAtMs: number;
}

export interface ITogetherChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAtMs: number;
  /** emoji -> array of participant IDs who reacted */
  reactions?: Record<string, string[]>;
}

export interface ITogetherSharedTimer {
  sessionId: string;
  roomId: string;
  kind: TimerKind;
  durationMs: number;
  startedAtMs: number;
  endsAtMs: number;
  state: 'idle' | 'running' | 'ended';
  initiatedBy: string;
}

export interface ITogetherRoom {
  id: string;
  code: string;
  settings: ITogetherRoomSettings;
  creatorId: string;
  createdAtMs: number;
  expiresAtMs: number;
  participants: ITogetherParticipant[];
  messages: ITogetherChatMessage[];
  sharedTimer: ITogetherSharedTimer | null;
}

function randomCodeChunk(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)]!;
  }
  return out;
}

export function generateRoomCode(): string {
  return `TM-${randomCodeChunk()}-${randomCodeChunk()}`;
}

export function normalizeRoomCode(input: string): string {
  return input.trim().toUpperCase();
}

export function validateRoomCodeFormat(code: string): boolean {
  return ROOM_CODE_RE.test(normalizeRoomCode(code));
}

export function createTogetherRoom(params: {
  creatorId: string;
  creatorName: string;
  settings: Partial<ITogetherRoomSettings>;
  nowMs?: number;
}): ITogetherRoom {
  const now = params.nowMs ?? Date.now();
  const roomId = `room_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const code = generateRoomCode();
  const maxParticipants = ROOM_CAPACITY_OPTIONS.includes(
    (params.settings.maxParticipants ?? 4) as (typeof ROOM_CAPACITY_OPTIONS)[number],
  )
    ? (params.settings.maxParticipants ?? 4)
    : 4;

  const settings: ITogetherRoomSettings = {
    name: params.settings.name?.trim() || 'Quiet Study Room',
    maxParticipants,
    isPrivate: params.settings.isPrivate ?? true,
    allowVoice: params.settings.allowVoice ?? true,
    allowVideo: params.settings.allowVideo ?? true,
    allowScreenShare: params.settings.allowScreenShare ?? true,
  };

  return {
    id: roomId,
    code,
    settings,
    creatorId: params.creatorId,
    createdAtMs: now,
    expiresAtMs: now + ROOM_TTL_MS,
    participants: [
      {
        id: params.creatorId,
        displayName: params.creatorName.trim() || 'Host',
        isCreator: true,
        micOn: false,
        cameraOn: false,
        screenSharing: false,
        focusStatus: 'idle',
        joinedAtMs: now,
      },
    ],
    messages: [],
    sharedTimer: null,
  };
}

export function canJoinRoom(
  room: ITogetherRoom | null,
  codeInput: string,
  nowMs = Date.now(),
): { ok: true } | { ok: false; error: string } {
  const normalized = normalizeRoomCode(codeInput);
  if (!validateRoomCodeFormat(normalized)) {
    return { ok: false, error: 'Room code must match TM-XXXX-XXXX format.' };
  }
  if (!room || room.code !== normalized) {
    return { ok: false, error: 'Room not found. Double-check the code or confirm the room is active.' };
  }
  if (nowMs > room.expiresAtMs) {
    return { ok: false, error: 'This room has expired.' };
  }
  if (room.participants.length >= room.settings.maxParticipants) {
    return { ok: false, error: `Room is full (${room.settings.maxParticipants}/${room.settings.maxParticipants}).` };
  }
  return { ok: true };
}

export function getSharedTimerRemainingMs(
  timer: ITogetherSharedTimer | null,
  nowMs: number,
): number {
  if (!timer || timer.state !== 'running') return timer ? Math.max(0, timer.durationMs) : 0;
  return Math.max(0, timer.endsAtMs - nowMs);
}

/**
 * Calculates THIS participant's actual overlap duration with a shared room timer
 * so late joiners never get credited for time before they joined.
 */
export function buildTogetherSessionRecord(params: {
  room: ITogetherRoom;
  timer: ITogetherSharedTimer;
  participantJoinedAtMs: number;
  endedAtMs: number;
  completed: boolean;
}): IFocusSessionRecord {
  const actualStart = Math.max(params.timer.startedAtMs, params.participantJoinedAtMs);
  const actualEnd = Math.max(actualStart, Math.min(params.endedAtMs, params.timer.endsAtMs));
  const durationMs = Math.max(0, actualEnd - actualStart);

  return {
    id: `tg_${params.timer.sessionId}`,
    kind: params.timer.kind,
    subject: params.room.settings.name,
    task: 'Focus Together session',
    startedAtMs: actualStart,
    endedAtMs: actualEnd,
    durationMs,
    plannedDurationMs: params.timer.durationMs,
    status: params.completed ? 'completed' : 'interrupted',
    linkedTaskId: null,
    source: 'together',
    roomId: params.room.id,
    roomName: params.room.settings.name,
  };
}

export function validateChatMessage(text: string): { ok: true; text: string } | { ok: false; error: string } {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: 'Message cannot be empty.' };
  if (trimmed.length > MAX_CHAT_LENGTH) {
    return { ok: false, error: `Message must be ${MAX_CHAT_LENGTH} characters or fewer.` };
  }
  return { ok: true, text: trimmed };
}
