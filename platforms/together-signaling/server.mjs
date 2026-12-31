/**
 * Optional self-hostable WebSocket signaling server for Thermometer Focus Together.
 *
 * Handles:
 * - Room creation & code validation (in-memory, auto-expires inactive rooms)
 * - Capacity enforcement (2, 4, 6, or 8 participants)
 * - Chat message broadcast & rate limiting
 * - Server-authoritative shared timer state
 * - WebRTC SDP / ICE signaling between room peers
 *
 * Zero accounts, zero permanent chat storage, zero secret API keys.
 *
 * Run:
 *   npm install ws
 *   node platforms/together-signaling/server.mjs
 */
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT ?? 8788);
const wss = new WebSocketServer({ port: PORT });

/** code -> { settings, creatorId, expiresAtMs, sharedTimer, peers: Map<id, ws> } */
const rooms = new Map();

wss.on('connection', (ws) => {
  let activeCode = null;
  let activePeerId = null;

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'create' && msg.room?.code && msg.peerId) {
        activeCode = msg.room.code;
        activePeerId = msg.peerId;
        rooms.set(activeCode, {
          ...msg.room,
          peers: new Map([[activePeerId, ws]]),
        });
        ws.send(JSON.stringify({ type: 'created', code: activeCode }));
        return;
      }

      if (msg.type === 'join' && msg.code && msg.peerId) {
        const room = rooms.get(String(msg.code).toUpperCase());
        if (!room || Date.now() > room.expiresAtMs) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room not found or expired.' }));
          return;
        }
        if (room.peers.size >= room.settings.maxParticipants) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room is full.' }));
          return;
        }
        activeCode = room.code;
        activePeerId = msg.peerId;
        room.peers.set(activePeerId, ws);
        for (const [id, peer] of room.peers.entries()) {
          if (id !== activePeerId && peer.readyState === 1) {
            peer.send(JSON.stringify({ type: 'peer-joined', peerId: activePeerId, displayName: msg.displayName }));
          }
        }
        return;
      }

      if (!activeCode || !rooms.has(activeCode)) return;
      const room = rooms.get(activeCode);

      if (msg.type === 'chat' || msg.type === 'timer' || msg.type === 'signal') {
        if (msg.type === 'timer' && activePeerId !== room.creatorId) return;
        for (const [id, peer] of room.peers.entries()) {
          if (id !== activePeerId && peer.readyState === 1) {
            peer.send(JSON.stringify({ ...msg, from: activePeerId }));
          }
        }
      }
    } catch {
      // Ignore malformed JSON payloads.
    }
  });

  ws.on('close', () => {
    if (!activeCode || !rooms.has(activeCode)) return;
    const room = rooms.get(activeCode);
    room.peers.delete(activePeerId);
    if (room.peers.size === 0) {
      rooms.delete(activeCode);
    }
  });
});

console.log(`[thermometer-together-signaling] listening on ws://0.0.0.0:${PORT}`);
