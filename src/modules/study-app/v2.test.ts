import { describe, expect, it } from 'vitest';
import { AMBIENT_CHANNELS } from './audio/noiseEngine';
import { isSupportedAudioFile, stripAudioExtension } from './storage/musicLibrary';
import {
  createDeviceIdentity,
  createPairingInvitation,
  decryptSyncPayload,
  encryptSyncPayload,
  mergeSyncSnapshots,
  parseAndValidatePairingUri,
} from './sync/syncEngine';
import { DEFAULT_SETTINGS } from './types/domain';

describe('v2.0 Advanced Music Library', () => {
  it('contains exactly 40 unique built-in tracks across required categories', () => {
    expect(AMBIENT_CHANNELS).toHaveLength(40);
    const ids = new Set(AMBIENT_CHANNELS.map((c) => c.id));
    const titles = new Set(AMBIENT_CHANNELS.map((c) => c.title));
    expect(ids.size).toBe(40);
    expect(titles.size).toBe(40);

    expect(AMBIENT_CHANNELS.filter((c) => c.category === 'Lo-fi')).toHaveLength(5);
    expect(AMBIENT_CHANNELS.filter((c) => c.category === 'Classical')).toHaveLength(4);
    expect(AMBIENT_CHANNELS.filter((c) => c.category === 'Ambient')).toHaveLength(4);
    expect(AMBIENT_CHANNELS.filter((c) => c.category === 'Frequency')).toHaveLength(5);
    expect(AMBIENT_CHANNELS.filter((c) => c.category === 'Atmosphere')).toHaveLength(4);
    expect(AMBIENT_CHANNELS.some((c) => c.id === 'freq-40hz-hum')).toBe(true);
  });

  it('validates supported custom audio file formats and strips extensions', () => {
    expect(isSupportedAudioFile({ name: 'focus-mix.mp3' })).toBe(true);
    expect(isSupportedAudioFile({ name: 'rain.wav' })).toBe(true);
    expect(isSupportedAudioFile({ name: 'piano.flac' })).toBe(true);
    expect(isSupportedAudioFile({ name: 'lecture.m4a' })).toBe(true);
    expect(isSupportedAudioFile({ name: 'loop.ogg' })).toBe(true);
    expect(isSupportedAudioFile({ name: 'track.aac' })).toBe(true);
    expect(isSupportedAudioFile({ name: 'malware.exe', type: 'application/octet-stream' })).toBe(false);
    expect(stripAudioExtension('Midnight Session.mp3')).toBe('Midnight Session');
  });
});

describe('v2.0 Thermometer Sync engine', () => {
  it('creates expiring, single-use pairing invitations and rejects replay/expiry', () => {
    const id = createDeviceIdentity();
    const now = 1_700_000_000_000;
    const { invitation, uri } = createPairingInvitation(id, 'wss://relay.example', now);

    const valid = parseAndValidatePairingUri(uri, [], now + 10_000);
    expect(valid.ok).toBe(true);

    const replay = parseAndValidatePairingUri(uri, [invitation.nonce], now + 10_000);
    expect(replay.ok).toBe(false);

    const expired = parseAndValidatePairingUri(uri, [], invitation.expiresAtMs + 1);
    expect(expired.ok).toBe(false);

    const invalid = parseAndValidatePairingUri('https://evil.example', [], now);
    expect(invalid.ok).toBe(false);
  });

  it('encrypts and decrypts sync payloads with AES-GCM', async () => {
    const id = createDeviceIdentity();
    const { invitation } = createPairingInvitation(id);
    const payload = {
      schemaVersion: 1 as const,
      senderDeviceId: id.deviceId,
      sentAtMs: Date.now(),
      favouriteIds: ['lofi-midnight-tape'],
    };
    const env = await encryptSyncPayload(payload, invitation.secretHex, invitation.roomId, id.deviceId);
    expect(env.ciphertextBase64.length).toBeGreaterThan(0);
    const decoded = await decryptSyncPayload(env, invitation.secretHex);
    expect(decoded.favouriteIds).toEqual(['lofi-midnight-tape']);
  });

  it('merges tasks with LWW & tombstones, deduplicates sessions, and flags missing local audio', () => {
    const merged = mergeSyncSnapshots(
      {
        tasks: [
          {
            id: 't1',
            title: 'Old title',
            subject: 'Math',
            date: '2026-12-27',
            time: '09:00',
            durationMinutes: 50,
            completed: false,
            reminderEnabled: true,
            reminderMinutesBefore: 10,
            createdAtMs: 100,
            updatedAtMs: 100,
          },
          {
            id: 't_deleted',
            title: 'Should be deleted',
            subject: '',
            date: '2026-12-27',
            time: '10:00',
            durationMinutes: 25,
            completed: false,
            reminderEnabled: false,
            reminderMinutesBefore: 0,
            createdAtMs: 50,
            updatedAtMs: 50,
          },
        ],
        taskTombstones: { t_deleted: 200 },
        sessions: [
          {
            id: 's1',
            kind: 'focus',
            subject: 'Math',
            task: '',
            startedAtMs: 1000,
            endedAtMs: 2000,
            durationMs: 1000,
            plannedDurationMs: 1000,
            status: 'completed',
            linkedTaskId: null,
          },
        ],
        settings: DEFAULT_SETTINGS,
        settingsUpdatedAtMs: 10,
        playlists: [],
        favouriteIds: ['heavy-rain'],
        recentIds: ['heavy-rain'],
        customTracks: [],
      },
      {
        schemaVersion: 1,
        senderDeviceId: 'dev_remote',
        sentAtMs: 500,
        tasks: [
          {
            id: 't1',
            title: 'Updated remotely',
            subject: 'Math',
            date: '2026-12-27',
            time: '09:00',
            durationMinutes: 50,
            completed: true,
            reminderEnabled: true,
            reminderMinutesBefore: 10,
            createdAtMs: 100,
            updatedAtMs: 300,
          },
        ],
        sessions: [
          {
            id: 's1',
            kind: 'focus',
            subject: 'Math',
            task: '',
            startedAtMs: 1000,
            endedAtMs: 2000,
            durationMs: 1000,
            plannedDurationMs: 1000,
            status: 'completed',
            linkedTaskId: null,
          },
        ],
        favouriteIds: ['lofi-midnight-tape'],
        customTrackRefs: [
          {
            id: 'custom_remote_1',
            title: 'Study Mix',
            fileName: 'study-mix.mp3',
            mimeType: 'audio/mpeg',
            sizeBytes: 12345,
            durationSec: 180,
            addedAtMs: 200,
          },
        ],
      },
    );

    expect(merged.tasks).toHaveLength(1);
    expect(merged.tasks[0]?.title).toBe('Updated remotely');
    expect(merged.tasks[0]?.completed).toBe(true);
    expect(merged.sessions).toHaveLength(1);
    expect(merged.favouriteIds).toEqual(expect.arrayContaining(['heavy-rain', 'lofi-midnight-tape']));
    expect(merged.customTracks[0]?.missingLocalFile).toBe(true);
  });
});
