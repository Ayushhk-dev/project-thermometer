/**
 * Optional self-hostable encrypted WebSocket relay for Thermometer Sync.
 *
 * - Stores ZERO readable personal data (routes opaque AES-GCM envelopes only).
 * - Requires ZERO accounts, emails, or passwords.
 * - Keeps room routing tables strictly in memory.
 *
 * Run locally for same-Wi-Fi sync or behind TLS (wss://) for cross-network sync:
 *   node platforms/sync-relay/server.mjs
 */
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT ?? 8787);
const wss = new WebSocketServer({ port: PORT });

/** roomId -> Set<WebSocket> */
const rooms = new Map();

wss.on('connection', (socket) => {
  let joinedRoom = null;

  socket.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'join' && typeof msg.roomId === 'string') {
        joinedRoom = msg.roomId.slice(0, 64);
        if (!rooms.has(joinedRoom)) rooms.set(joinedRoom, new Set());
        rooms.get(joinedRoom).add(socket);
        return;
      }
      if (msg.type === 'envelope' && joinedRoom && msg.envelope) {
        const peers = rooms.get(joinedRoom);
        if (!peers) return;
        const payload = JSON.stringify({ type: 'envelope', envelope: msg.envelope });
        for (const peer of peers) {
          if (peer !== socket && peer.readyState === 1) {
            peer.send(payload);
          }
        }
      }
    } catch {
      // Ignore malformed payloads cleanly.
    }
  });

  socket.on('close', () => {
    if (joinedRoom && rooms.has(joinedRoom)) {
      const peers = rooms.get(joinedRoom);
      peers.delete(socket);
      if (peers.size === 0) rooms.delete(joinedRoom);
    }
  });
});

console.log(`[thermometer-sync-relay] listening on ws://0.0.0.0:${PORT}`);
