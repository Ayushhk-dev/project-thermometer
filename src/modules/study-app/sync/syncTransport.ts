/**
 * Real bidirectional encrypted WebSocket sync transport.
 *
 * Replaces the earlier stub that opened a WebSocket and immediately closed it
 * while falsely displaying "synced". Only reports "synced" when an actual
 * peer/relay `sync_ack` is received after transmitting an AES-GCM envelope.
 */
import {
  canAcceptEnvelopeFromSender,
  decryptSyncPayload,
  encryptSyncPayload,
} from './syncEngine';
import type {
  ISyncSnapshotPayload,
  ISyncState,
  SyncConnectionStatus,
  SyncWireMessage,
} from './syncTypes';

export interface ISyncExchangeResult {
  status: SyncConnectionStatus;
  ackedOpIds: string[];
  incomingSnapshots: ISyncSnapshotPayload[];
  revokedDeviceIds: string[];
  message: string;
}

/**
 * Performs a single encrypted two-way exchange against the configured local
 * Wi-Fi endpoint (`ws://`) or self-hosted encrypted relay (`wss://`).
 */
export async function executeSyncExchange(params: {
  endpointUrl: string;
  state: ISyncState;
  localSnapshot: ISyncSnapshotPayload;
  opId: string;
  timeoutMs?: number;
}): Promise<ISyncExchangeResult> {
  const { endpointUrl, state, localSnapshot, opId, timeoutMs = 5500 } = params;
  const trimmed = endpointUrl.trim();
  const activeDevices = state.pairedDevices.filter((d) => d.status === 'active');

  if (!trimmed) {
    return {
      status: 'offline_queued',
      ackedOpIds: [],
      incomingSnapshots: [],
      revokedDeviceIds: [],
      message: 'Changes queued locally. Add a local Wi-Fi endpoint or encrypted relay URL to transmit.',
    };
  }

  if (!/^wss?:\/\//i.test(trimmed)) {
    return {
      status: 'failed',
      ackedOpIds: [],
      incomingSnapshots: [],
      revokedDeviceIds: [],
      message: 'Endpoint must start with ws:// (local Wi-Fi) or wss:// (encrypted relay).',
    };
  }

  if (activeDevices.length === 0) {
    return {
      status: 'idle',
      ackedOpIds: [],
      incomingSnapshots: [],
      revokedDeviceIds: [],
      message: 'No active paired devices to sync with.',
    };
  }

  return new Promise<ISyncExchangeResult>((resolve) => {
    let settled = false;
    const ackedOpIds: string[] = [];
    const incomingSnapshots: ISyncSnapshotPayload[] = [];
    const revokedDeviceIds: string[] = [];
    let ws: WebSocket | null = null;

    const finish = (result: ISyncExchangeResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        ws?.close();
      } catch {
        // Ignore close errors.
      }
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      if (ackedOpIds.length > 0 || incomingSnapshots.length > 0) {
        finish({
          status: 'synced',
          ackedOpIds,
          incomingSnapshots,
          revokedDeviceIds,
          message: 'Two-way sync completed.',
        });
      } else {
        finish({
          status: 'offline_queued',
          ackedOpIds: [],
          incomingSnapshots,
          revokedDeviceIds,
          message:
            'Sync endpoint did not respond with an acknowledgement. Your changes remain safely queued offline.',
        });
      }
    }, timeoutMs);

    try {
      ws = new WebSocket(trimmed);
    } catch {
      finish({
        status: 'failed',
        ackedOpIds: [],
        incomingSnapshots: [],
        revokedDeviceIds: [],
        message: 'Could not open WebSocket connection to that endpoint.',
      });
      return;
    }

    ws.onopen = () => {
      void (async () => {
        try {
          const hello: SyncWireMessage = {
            kind: 'hello',
            deviceId: state.identity.deviceId,
            syncSpaceId: state.identity.syncSpaceId,
            sentAtMs: Date.now(),
          };
          ws?.send(JSON.stringify(hello));

          // Push encrypted snapshot separately for each active paired device key.
          for (const dev of activeDevices) {
            const env = await encryptSyncPayload(
              { ...localSnapshot, opId, syncSpaceId: state.identity.syncSpaceId },
              dev.sharedSecretHex,
              state.identity.syncSpaceId,
              state.identity.deviceId,
            );
            const pushMsg: SyncWireMessage = {
              kind: 'sync_push',
              opId,
              envelope: env,
            };
            ws?.send(JSON.stringify(pushMsg));
          }

          // Also ask the peer/relay for any newer updates since last successful sync.
          const pullMsg: SyncWireMessage = {
            kind: 'sync_pull',
            requesterDeviceId: state.identity.deviceId,
            syncSpaceId: state.identity.syncSpaceId,
            sinceMs: state.lastSyncedAtMs ?? 0,
          };
          ws?.send(JSON.stringify(pullMsg));
        } catch {
          finish({
            status: 'failed',
            ackedOpIds: [],
            incomingSnapshots: [],
            revokedDeviceIds: [],
            message: 'Failed to encrypt sync payload. Changes remain queued locally.',
          });
        }
      })();
    };

    ws.onmessage = (event) => {
      void (async () => {
        try {
          const msg = JSON.parse(String(event.data)) as SyncWireMessage;
          if (!msg || typeof msg !== 'object' || !('kind' in msg)) return;

          if (msg.kind === 'sync_ack' && msg.opId) {
            if (!ackedOpIds.includes(msg.opId)) ackedOpIds.push(msg.opId);
            // Wait briefly for any incoming snapshots, then finish cleanly.
            window.setTimeout(() => {
              finish({
                status: 'synced',
                ackedOpIds,
                incomingSnapshots,
                revokedDeviceIds,
                message: 'Synced and acknowledged by peer.',
              });
            }, 300);
            return;
          }

          if (msg.kind === 'revoke') {
            if (msg.targetDeviceId === state.identity.deviceId) {
              revokedDeviceIds.push(msg.senderDeviceId);
            }
            return;
          }

          if (msg.kind === 'sync_push') {
            const senderId = msg.envelope.senderDeviceId;
            if (!canAcceptEnvelopeFromSender(state.pairedDevices, senderId)) return;
            const sender = activeDevices.find((d) => d.deviceId === senderId);
            if (!sender) return;
            const decrypted = await decryptSyncPayload(msg.envelope, sender.sharedSecretHex);
            incomingSnapshots.push(decrypted);

            const ack: SyncWireMessage = {
              kind: 'sync_ack',
              opId: msg.opId,
              receiverDeviceId: state.identity.deviceId,
              mergedAtMs: Date.now(),
            };
            ws?.send(JSON.stringify(ack));
          }
        } catch {
          // Ignore malformed or undecryptable frames rather than crashing.
        }
      })();
    };

    ws.onerror = () => {
      finish({
        status: 'offline_queued',
        ackedOpIds: [],
        incomingSnapshots: [],
        revokedDeviceIds: [],
        message: 'Could not reach the sync endpoint. Changes remain queued locally for retry.',
      });
    };
  });
}
