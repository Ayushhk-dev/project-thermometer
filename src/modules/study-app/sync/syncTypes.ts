import type { IAppSettings, IFocusSessionRecord, IScheduleTask } from '../types/domain';
import type { ICustomAudioTrack, IMusicPlaylist } from '../storage/musicLibrary';

export type SyncPlatform = 'web' | 'windows' | 'linux' | 'android' | 'unknown';

export type SyncTransportMode = 'local-wifi' | 'encrypted-relay';

export type SyncConnectionStatus =
  | 'idle'
  | 'invitation_created'
  | 'awaiting_confirmation'
  | 'paired'
  | 'initial_syncing'
  | 'synced'
  | 'offline_queued'
  | 'failed';

export interface IDeviceIdentity {
  deviceId: string;
  syncSpaceId: string;
  deviceName: string;
  platform: SyncPlatform;
  publicKeyFingerprint: string;
  createdAtMs: number;
}

export interface IPairedDevice {
  deviceId: string;
  syncSpaceId: string;
  deviceName: string;
  platform: SyncPlatform;
  pairedAtMs: number;
  lastSyncedAtMs: number | null;
  sharedSecretHex: string;
  status: 'active' | 'revoked';
}

export interface IPairingInvitation {
  v: 1;
  roomId: string;
  syncSpaceId: string;
  shortCode: string;
  nonce: string;
  /** Ephemeral single-use handshake secret — never reused as device identity. */
  secretHex: string;
  deviceId: string;
  deviceName: string;
  platform: SyncPlatform;
  expiresAtMs: number;
  relayUrl?: string;
}

export interface ISyncOutboxEntry {
  id: string;
  type: 'snapshot_push' | 'pair_confirm' | 'revoke';
  createdAtMs: number;
  attempts: number;
}

export interface ISyncDiagnosticEntry {
  id: string;
  atMs: number;
  status: SyncConnectionStatus;
  event: string;
  meta?: Record<string, string | number | boolean | null>;
}

export interface ISyncPreferences {
  autoSync: boolean;
  syncTasks: boolean;
  syncSessions: boolean;
  syncSettings: boolean;
  syncPlaylists: boolean;
  /** Optional self-hosted encrypted WebSocket relay URL (e.g. wss://sync.example.com). */
  relayUrl: string;
  /** Optional local Wi-Fi endpoint (e.g. ws://192.168.1.24:8787). */
  localEndpointUrl: string;
}

export const DEFAULT_SYNC_PREFERENCES: ISyncPreferences = {
  autoSync: true,
  syncTasks: true,
  syncSessions: true,
  syncSettings: true,
  syncPlaylists: true,
  relayUrl: '',
  localEndpointUrl: '',
};

export interface ISyncState {
  identity: IDeviceIdentity;
  pairedDevices: IPairedDevice[];
  activeInvitations: IPairingInvitation[];
  consumedNonces: string[];
  cancelledNonces: string[];
  outbox: ISyncOutboxEntry[];
  diagnostics: ISyncDiagnosticEntry[];
  taskTombstones: Record<string, number>;
  preferences: ISyncPreferences;
  lastSyncedAtMs: number | null;
  settingsUpdatedAtMs: number;
}

export interface ISyncSnapshotPayload {
  schemaVersion: 1;
  opId?: string;
  syncSpaceId?: string;
  senderDeviceId: string;
  sentAtMs: number;
  tasks?: IScheduleTask[];
  taskTombstones?: Record<string, number>;
  sessions?: IFocusSessionRecord[];
  settings?: Partial<IAppSettings>;
  settingsUpdatedAtMs?: number;
  playlists?: IMusicPlaylist[];
  favouriteIds?: string[];
  recentIds?: string[];
  /** Metadata & file references only — never raw audio binaries. */
  customTrackRefs?: Omit<ICustomAudioTrack, 'missingLocalFile'>[];
}

export interface IEncryptedSyncEnvelope {
  v: 1;
  roomId: string;
  senderDeviceId: string;
  ivBase64: string;
  ciphertextBase64: string;
  sentAtMs: number;
}

export type SyncWireMessage =
  | { kind: 'hello'; deviceId: string; syncSpaceId: string; sentAtMs: number }
  | { kind: 'sync_push'; opId: string; envelope: IEncryptedSyncEnvelope }
  | { kind: 'sync_pull'; requesterDeviceId: string; syncSpaceId: string; sinceMs: number }
  | { kind: 'sync_ack'; opId: string; receiverDeviceId: string; mergedAtMs: number }
  | { kind: 'revoke'; senderDeviceId: string; targetDeviceId: string; revokedAtMs: number };

export interface ISyncMergeResult {
  tasks: IScheduleTask[];
  taskTombstones: Record<string, number>;
  sessions: IFocusSessionRecord[];
  settings: IAppSettings;
  settingsUpdatedAtMs: number;
  playlists: IMusicPlaylist[];
  favouriteIds: string[];
  recentIds: string[];
  customTracks: ICustomAudioTrack[];
  conflictsResolved: number;
}
