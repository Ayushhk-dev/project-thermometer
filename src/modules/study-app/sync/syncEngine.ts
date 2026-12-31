/**
 * Thermometer Sync cryptographic identity, QR + 8-char short-code pairing validator,
 * rate limiter, AES-GCM payload encryption, offline outbox queue, redacted diagnostics,
 * and idempotent CRDT-style merge engine.
 *
 * Works across Web, Windows (Tauri 2), Linux (Tauri 2), and Android (Capacitor 8) with zero
 * account registration, zero readable data stored on any relay, and safe
 * offline-first conflict resolution.
 */
import type { IAppSettings, IFocusSessionRecord, IScheduleTask } from '../types/domain';
import type { ICustomAudioTrack, IMusicPlaylist } from '../storage/musicLibrary';
import {
  DEFAULT_SYNC_PREFERENCES,
  type IDeviceIdentity,
  type IEncryptedSyncEnvelope,
  type IPairedDevice,
  type IPairingInvitation,
  type ISyncDiagnosticEntry,
  type ISyncMergeResult,
  type ISyncOutboxEntry,
  type ISyncSnapshotPayload,
  type ISyncState,
  type SyncConnectionStatus,
  type SyncPlatform,
} from './syncTypes';

export const SYNC_STORAGE_KEY = 'thermometer_sync_state_v1';
export const PAIRING_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const PAIRING_URI_PREFIX = 'thermometer-sync://pair?d=';

/** Unambiguous uppercase alphabet (excludes O, 0, I, 1). */
export const PAIRING_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PAIRING_CODE_LENGTH = 8;

const REDACTED_KEY_PATTERN = /secret|key|token|password|cipher|ivbase64|task|session|playlist|title|note|content|body/i;

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function generateShortPairingCode(): string {
  const bytes = randomBytes(PAIRING_CODE_LENGTH);
  let out = '';
  for (let i = 0; i < PAIRING_CODE_LENGTH; i += 1) {
    out += PAIRING_CODE_ALPHABET[bytes[i]! % PAIRING_CODE_ALPHABET.length];
  }
  return out;
}

export function normalizeShortCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatShortCodeDisplay(code: string): string {
  const clean = normalizeShortCode(code);
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
}

export function createSyncAttemptLimiter(maxAttempts = 5, windowMs = 60_000) {
  let failures: number[] = [];
  return {
    allow(nowMs = Date.now()): boolean {
      failures = failures.filter((ts) => nowMs - ts < windowMs);
      return failures.length < maxAttempts;
    },
    recordFailure(nowMs = Date.now()): void {
      failures = failures.filter((ts) => nowMs - ts < windowMs);
      failures.push(nowMs);
    },
    remainingAttempts(nowMs = Date.now()): number {
      failures = failures.filter((ts) => nowMs - ts < windowMs);
      return Math.max(0, maxAttempts - failures.length);
    },
    reset(): void {
      failures = [];
    },
  };
}

export function redactSyncLogMeta(
  input: Record<string, unknown>,
): Record<string, string | number | boolean | null> {
  const safe: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(input)) {
    if (REDACTED_KEY_PATTERN.test(key)) {
      safe[key] = '[REDACTED]';
      continue;
    }
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      safe[key] = value;
    } else if (Array.isArray(value)) {
      safe[key] = `array(${value.length})`;
    } else {
      safe[key] = '[OBJECT]';
    }
  }
  return safe;
}

export function appendSyncDiagnostic(
  diagnostics: ISyncDiagnosticEntry[],
  status: SyncConnectionStatus,
  event: string,
  meta?: Record<string, unknown>,
): ISyncDiagnosticEntry[] {
  const entry: ISyncDiagnosticEntry = {
    id: `diag_${bytesToHex(randomBytes(4))}`,
    atMs: Date.now(),
    status,
    event,
    ...(meta ? { meta: redactSyncLogMeta(meta) } : {}),
  };
  return [entry, ...diagnostics].slice(0, 25);
}

export function enqueueSyncOutbox(
  queue: ISyncOutboxEntry[],
  entry: ISyncOutboxEntry,
): ISyncOutboxEntry[] {
  if (queue.some((item) => item.id === entry.id)) {
    return queue;
  }
  return [...queue, entry].slice(-50);
}

export function drainSyncOutbox(
  queue: ISyncOutboxEntry[],
  ackedIds: string[],
): ISyncOutboxEntry[] {
  if (ackedIds.length === 0) return queue;
  const acked = new Set(ackedIds);
  return queue.filter((item) => !acked.has(item.id));
}

export function canAcceptEnvelopeFromSender(
  pairedDevices: IPairedDevice[],
  senderDeviceId: string,
): boolean {
  const match = pairedDevices.find((d) => d.deviceId === senderDeviceId);
  return Boolean(match && match.status === 'active');
}

export function detectSyncPlatform(): SyncPlatform {
  if (typeof window === 'undefined') return 'unknown';
  if (typeof (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ !== 'undefined') {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
    if (ua.includes('win')) return 'windows';
    if (ua.includes('linux') || ua.includes('x11') || ua.includes('wayland')) return 'linux';
    return 'windows';
  }
  const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string; isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.() && cap.getPlatform?.() === 'android') {
    return 'android';
  }
  return 'web';
}

function defaultDeviceName(platform: SyncPlatform): string {
  if (platform === 'windows') return 'Windows PC';
  if (platform === 'linux') return 'Linux PC';
  if (platform === 'android') return 'Android Device';
  if (platform === 'web') return 'Web Browser';
  return 'Thermometer Device';
}

export function createDeviceIdentity(): IDeviceIdentity {
  const platform = detectSyncPlatform();
  const idHex = bytesToHex(randomBytes(8));
  const spaceHex = bytesToHex(randomBytes(6)).toUpperCase();
  const fpHex = bytesToHex(randomBytes(4)).toUpperCase();
  return {
    deviceId: `dev_${idHex}`,
    syncSpaceId: `spc_${spaceHex}`,
    deviceName: defaultDeviceName(platform),
    platform,
    publicKeyFingerprint: `${fpHex.slice(0, 4)}-${fpHex.slice(4, 8)}`,
    createdAtMs: Date.now(),
  };
}

function makeFreshSyncState(): ISyncState {
  return {
    identity: createDeviceIdentity(),
    pairedDevices: [],
    activeInvitations: [],
    consumedNonces: [],
    cancelledNonces: [],
    outbox: [],
    diagnostics: [],
    taskTombstones: {},
    preferences: { ...DEFAULT_SYNC_PREFERENCES },
    lastSyncedAtMs: null,
    settingsUpdatedAtMs: 0,
  };
}

export function loadSyncState(): ISyncState {
  if (typeof window === 'undefined') {
    return makeFreshSyncState();
  }
  try {
    const raw = window.localStorage.getItem(SYNC_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ISyncState>;
      if (parsed.identity && typeof parsed.identity.deviceId === 'string') {
        const identity: IDeviceIdentity = {
          ...parsed.identity,
          syncSpaceId:
            typeof parsed.identity.syncSpaceId === 'string' && parsed.identity.syncSpaceId.trim()
              ? parsed.identity.syncSpaceId
              : `spc_${bytesToHex(randomBytes(6)).toUpperCase()}`,
        };
        return {
          identity,
          pairedDevices: Array.isArray(parsed.pairedDevices)
            ? parsed.pairedDevices.map((d) => ({
                ...d,
                syncSpaceId: d.syncSpaceId || identity.syncSpaceId,
              }))
            : [],
          activeInvitations: Array.isArray(parsed.activeInvitations) ? parsed.activeInvitations : [],
          consumedNonces: Array.isArray(parsed.consumedNonces) ? parsed.consumedNonces : [],
          cancelledNonces: Array.isArray(parsed.cancelledNonces) ? parsed.cancelledNonces : [],
          outbox: Array.isArray(parsed.outbox) ? parsed.outbox : [],
          diagnostics: Array.isArray(parsed.diagnostics) ? parsed.diagnostics : [],
          taskTombstones:
            parsed.taskTombstones && typeof parsed.taskTombstones === 'object'
              ? parsed.taskTombstones
              : {},
          preferences: {
            ...DEFAULT_SYNC_PREFERENCES,
            ...(parsed.preferences ?? {}),
          },
          lastSyncedAtMs: typeof parsed.lastSyncedAtMs === 'number' ? parsed.lastSyncedAtMs : null,
          settingsUpdatedAtMs:
            typeof parsed.settingsUpdatedAtMs === 'number' ? parsed.settingsUpdatedAtMs : 0,
        };
      }
    }
  } catch {
    // Fall through to creating a fresh identity.
  }
  const fresh = makeFreshSyncState();
  saveSyncState(fresh);
  return fresh;
}

export function saveSyncState(state: ISyncState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function createPairingInvitation(
  identity: IDeviceIdentity,
  relayUrl?: string,
  nowMs = Date.now(),
): { invitation: IPairingInvitation; uri: string; shortCode: string } {
  const shortCode = generateShortPairingCode();
  const invitation: IPairingInvitation = {
    v: 1,
    roomId: `rm_${bytesToHex(randomBytes(12))}`,
    syncSpaceId: identity.syncSpaceId,
    shortCode,
    nonce: bytesToHex(randomBytes(12)),
    secretHex: bytesToHex(randomBytes(32)),
    deviceId: identity.deviceId,
    deviceName: identity.deviceName,
    platform: identity.platform,
    expiresAtMs: nowMs + PAIRING_TTL_MS,
    ...(relayUrl?.trim() ? { relayUrl: relayUrl.trim() } : {}),
  };
  const encoded = btoa(JSON.stringify(invitation))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return { invitation, uri: `${PAIRING_URI_PREFIX}${encoded}`, shortCode };
}

export function parseAndValidatePairingUri(
  rawInput: string,
  consumedNonces: string[],
  nowMs = Date.now(),
  cancelledNonces: string[] = [],
): { ok: true; invitation: IPairingInvitation } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed.startsWith(PAIRING_URI_PREFIX)) {
    return { ok: false, error: 'Invalid pairing code format.' };
  }
  const b64url = trimmed.slice(PAIRING_URI_PREFIX.length);
  try {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (b64.length % 4)) % 4;
    const json = atob(b64 + '='.repeat(padLen));
    const parsed = JSON.parse(json) as Partial<IPairingInvitation>;

    if (
      parsed.v !== 1 ||
      typeof parsed.roomId !== 'string' ||
      typeof parsed.nonce !== 'string' ||
      typeof parsed.secretHex !== 'string' ||
      parsed.secretHex.length !== 64 ||
      typeof parsed.deviceId !== 'string' ||
      typeof parsed.deviceName !== 'string' ||
      typeof parsed.expiresAtMs !== 'number'
    ) {
      return { ok: false, error: 'Pairing invitation is incomplete or corrupted.' };
    }

    if (nowMs > parsed.expiresAtMs) {
      return { ok: false, error: 'Pairing invitation has expired. Generate a new code.' };
    }

    if (cancelledNonces.includes(parsed.nonce)) {
      return { ok: false, error: 'This pairing invitation was cancelled.' };
    }

    if (consumedNonces.includes(parsed.nonce)) {
      return { ok: false, error: 'This pairing invitation was already used.' };
    }

    return {
      ok: true,
      invitation: {
        v: 1,
        roomId: parsed.roomId,
        syncSpaceId:
          typeof parsed.syncSpaceId === 'string' && parsed.syncSpaceId.trim()
            ? parsed.syncSpaceId
            : `spc_${parsed.roomId.slice(3, 15).toUpperCase()}`,
        shortCode:
          typeof parsed.shortCode === 'string' ? normalizeShortCode(parsed.shortCode) : '',
        nonce: parsed.nonce,
        secretHex: parsed.secretHex,
        deviceId: parsed.deviceId,
        deviceName: parsed.deviceName,
        platform: parsed.platform ?? 'unknown',
        expiresAtMs: parsed.expiresAtMs,
        ...(typeof parsed.relayUrl === 'string' ? { relayUrl: parsed.relayUrl } : {}),
      },
    };
  } catch {
    return { ok: false, error: 'Could not decode pairing invitation.' };
  }
}

export function parseAndValidatePairingCode(
  rawCode: string,
  knownInvitations: IPairingInvitation[],
  consumedNonces: string[],
  cancelledNonces: string[] = [],
  nowMs = Date.now(),
): { ok: true; invitation: IPairingInvitation } | { ok: false; error: string } {
  const normalized = normalizeShortCode(rawCode);
  if (normalized.length < 5 || normalized.length > 8) {
    return { ok: false, error: 'Enter the 8-character pairing code shown on the other device.' };
  }
  const match = knownInvitations.find((inv) => normalizeShortCode(inv.shortCode) === normalized);
  if (!match) {
    return {
      ok: false,
      error:
        'Code not recognized on this device yet. Scan the QR code directly, or ensure both devices share the same sync endpoint.',
    };
  }
  if (nowMs > match.expiresAtMs) {
    return { ok: false, error: 'Pairing code expired. Generate a new one.' };
  }
  if (cancelledNonces.includes(match.nonce)) {
    return { ok: false, error: 'This pairing code was cancelled.' };
  }
  if (consumedNonces.includes(match.nonce)) {
    return { ok: false, error: 'This pairing code was already used.' };
  }
  return { ok: true, invitation: match };
}

export function buildPairedDeviceFromInvitation(
  invitation: IPairingInvitation,
  nowMs = Date.now(),
): IPairedDevice {
  return {
    deviceId: invitation.deviceId,
    syncSpaceId: invitation.syncSpaceId,
    deviceName: invitation.deviceName,
    platform: invitation.platform,
    pairedAtMs: nowMs,
    lastSyncedAtMs: null,
    sharedSecretHex: invitation.secretHex,
    status: 'active',
  };
}

export async function encryptSyncPayload(
  payload: ISyncSnapshotPayload,
  sharedSecretHex: string,
  roomId: string,
  senderDeviceId: string,
): Promise<IEncryptedSyncEnvelope> {
  const keyBytes = hexToBytes(sharedSecretHex);
  const cryptoKey = await crypto.subtle.importKey('raw', keyBytes as BufferSource, 'AES-GCM', false, [
    'encrypt',
  ]);
  const iv = randomBytes(12);
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    cryptoKey,
    plaintext,
  );
  return {
    v: 1,
    roomId,
    senderDeviceId,
    ivBase64: bytesToBase64(iv),
    ciphertextBase64: bytesToBase64(new Uint8Array(cipherBuf)),
    sentAtMs: Date.now(),
  };
}

export async function decryptSyncPayload(
  envelope: IEncryptedSyncEnvelope,
  sharedSecretHex: string,
): Promise<ISyncSnapshotPayload> {
  const keyBytes = hexToBytes(sharedSecretHex);
  const cryptoKey = await crypto.subtle.importKey('raw', keyBytes as BufferSource, 'AES-GCM', false, [
    'decrypt',
  ]);
  const iv = base64ToBytes(envelope.ivBase64);
  const ciphertext = base64ToBytes(envelope.ciphertextBase64);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    cryptoKey,
    ciphertext as BufferSource,
  );
  return JSON.parse(new TextDecoder().decode(plainBuf)) as ISyncSnapshotPayload;
}

/**
 * Idempotent merge engine handling offline edits, task deletions (tombstones),
 * duplicate focus sessions, settings timestamps, and playlist metadata.
 * Custom audio binaries are never transmitted — missing files are flagged cleanly.
 */
export function mergeSyncSnapshots(
  local: {
    tasks: IScheduleTask[];
    taskTombstones: Record<string, number>;
    sessions: IFocusSessionRecord[];
    settings: IAppSettings;
    settingsUpdatedAtMs: number;
    playlists: IMusicPlaylist[];
    favouriteIds: string[];
    recentIds: string[];
    customTracks: ICustomAudioTrack[];
  },
  incoming: ISyncSnapshotPayload,
): ISyncMergeResult {
  let conflictsResolved = 0;

  // 1. Merge task tombstones (latest deletion timestamp wins).
  const taskTombstones: Record<string, number> = { ...local.taskTombstones };
  if (incoming.taskTombstones) {
    for (const [taskId, deletedAt] of Object.entries(incoming.taskTombstones)) {
      if (typeof deletedAt === 'number' && deletedAt > (taskTombstones[taskId] ?? 0)) {
        taskTombstones[taskId] = deletedAt;
      }
    }
  }

  // 2. Merge tasks by stable ID using LWW (updatedAtMs) respecting tombstones.
  const taskMap = new Map<string, IScheduleTask>();
  for (const task of local.tasks) {
    const tombstone = taskTombstones[task.id] ?? 0;
    if (tombstone >= task.updatedAtMs) {
      conflictsResolved += 1;
      continue;
    }
    taskMap.set(task.id, task);
  }
  if (incoming.tasks) {
    for (const remote of incoming.tasks) {
      const tombstone = taskTombstones[remote.id] ?? 0;
      if (tombstone >= remote.updatedAtMs) {
        conflictsResolved += 1;
        continue;
      }
      const existing = taskMap.get(remote.id);
      if (!existing) {
        taskMap.set(remote.id, remote);
      } else if (remote.updatedAtMs > existing.updatedAtMs) {
        taskMap.set(remote.id, remote);
        conflictsResolved += 1;
      }
    }
  }
  const tasks = Array.from(taskMap.values()).sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`),
  );

  // 3. Merge focus sessions by stable ID (never duplicates).
  const sessionMap = new Map<string, IFocusSessionRecord>();
  for (const s of local.sessions) sessionMap.set(s.id, s);
  if (incoming.sessions) {
    for (const remote of incoming.sessions) {
      const existing = sessionMap.get(remote.id);
      if (!existing || remote.endedAtMs > existing.endedAtMs) {
        sessionMap.set(remote.id, remote);
      }
    }
  }
  const sessions = Array.from(sessionMap.values()).sort((a, b) => b.startedAtMs - a.startedAtMs);

  // 4. Merge settings by timestamp (LWW).
  let settings = local.settings;
  let settingsUpdatedAtMs = local.settingsUpdatedAtMs;
  if (
    incoming.settings &&
    typeof incoming.settingsUpdatedAtMs === 'number' &&
    incoming.settingsUpdatedAtMs > local.settingsUpdatedAtMs
  ) {
    settings = { ...local.settings, ...incoming.settings };
    settingsUpdatedAtMs = incoming.settingsUpdatedAtMs;
    conflictsResolved += 1;
  }

  // 5. Merge playlists by stable ID using LWW.
  const playlistMap = new Map<string, IMusicPlaylist>();
  for (const pl of local.playlists) playlistMap.set(pl.id, pl);
  if (incoming.playlists) {
    for (const remote of incoming.playlists) {
      const existing = playlistMap.get(remote.id);
      if (!existing || remote.updatedAtMs > existing.updatedAtMs) {
        playlistMap.set(remote.id, remote);
      }
    }
  }
  const playlists = Array.from(playlistMap.values());

  // 6. Merge favourites & recently played sets.
  const favouriteIds = Array.from(
    new Set([...local.favouriteIds, ...(incoming.favouriteIds ?? [])]),
  );
  const recentIds = Array.from(
    new Set([...(incoming.recentIds ?? []), ...local.recentIds]),
  ).slice(0, 30);

  // 7. Merge custom track references (flagging any missing local audio file).
  const trackMap = new Map<string, ICustomAudioTrack>();
  for (const t of local.customTracks) trackMap.set(t.id, t);
  if (incoming.customTrackRefs) {
    for (const ref of incoming.customTrackRefs) {
      if (!trackMap.has(ref.id)) {
        trackMap.set(ref.id, { ...ref, missingLocalFile: true });
      }
    }
  }
  const customTracks = Array.from(trackMap.values());

  return {
    tasks,
    taskTombstones,
    sessions,
    settings,
    settingsUpdatedAtMs,
    playlists,
    favouriteIds,
    recentIds,
    customTracks,
    conflictsResolved,
  };
}
