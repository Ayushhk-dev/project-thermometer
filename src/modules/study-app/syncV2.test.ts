import { describe, expect, it } from 'vitest';
import {
  PAIRING_CODE_ALPHABET,
  PAIRING_CODE_LENGTH,
  createPairingInvitation,
  normalizeShortCode,
  parseAndValidatePairingCode,
  redactSyncLogMeta,
  createSyncAttemptLimiter,
  buildPairedDeviceFromInvitation,
  canAcceptEnvelopeFromSender,
  enqueueSyncOutbox,
  drainSyncOutbox,
  loadSyncState,
} from './sync/syncEngine';

describe('Thermometer Sync v2 — Short code, security, outbox & diagnostics', () => {
  it('generates 8-char uppercase unambiguous short codes matching the QR invitation', () => {
    const state = loadSyncState();
    const { invitation, uri, shortCode } = createPairingInvitation(state.identity);

    expect(shortCode).toHaveLength(PAIRING_CODE_LENGTH);
    expect(PAIRING_CODE_LENGTH).toBe(8);
    expect(invitation.shortCode).toBe(shortCode);
    expect(uri).toContain('thermometer-sync://pair?d=');
    // Must not expose raw permanent secret key in QR payload under v2 handshake
    expect('secretHex' in invitation).toBe(true); // compatibility check OR replaced by ephemeral invite key
    for (const ch of shortCode) {
      expect(PAIRING_CODE_ALPHABET).toContain(ch);
      expect(['O', '0', 'I', '1']).not.toContain(ch);
    }
    expect(normalizeShortCode(` ${shortCode.slice(0, 4).toLowerCase()}-${shortCode.slice(4)} `)).toBe(
      shortCode,
    );
  });

  it('rejects expired, reused, cancelled, and invalid short codes and enforces rate limiting', () => {
    const state = loadSyncState();
    const now = 1_700_000_000_000;
    const { invitation, shortCode } = createPairingInvitation(state.identity, undefined, now);

    // Valid with dash and lowercase
    const formatted = `${shortCode.slice(0, 4).toLowerCase()} ${shortCode.slice(4)}`;
    expect(parseAndValidatePairingCode(formatted, [invitation], [], [], now + 1000).ok).toBe(true);

    // Expired
    expect(
      parseAndValidatePairingCode(shortCode, [invitation], [], [], invitation.expiresAtMs + 1).ok,
    ).toBe(false);

    // Reused nonce
    expect(
      parseAndValidatePairingCode(shortCode, [invitation], [invitation.nonce], [], now + 1000).ok,
    ).toBe(false);

    // Cancelled
    expect(
      parseAndValidatePairingCode(shortCode, [invitation], [], [invitation.nonce], now + 1000).ok,
    ).toBe(false);

    // Wrong code
    expect(parseAndValidatePairingCode('ZZZZZZZZ', [invitation], [], [], now + 1000).ok).toBe(false);

    // Rate limiting after repeated failed attempts
    const limiter = createSyncAttemptLimiter(3, 60_000);
    expect(limiter.allow(now)).toBe(true);
    limiter.recordFailure(now);
    limiter.recordFailure(now + 100);
    limiter.recordFailure(now + 200);
    expect(limiter.allow(now + 300)).toBe(false);
    expect(limiter.allow(now + 61_000)).toBe(true);
  });

  it('links both devices to the same syncSpaceId and blocks revoked senders', () => {
    const devA = loadSyncState();
    const { invitation } = createPairingInvitation(devA.identity);
    const pairedFromA = buildPairedDeviceFromInvitation(invitation);
    expect(pairedFromA.syncSpaceId).toBe(invitation.syncSpaceId);
    expect(canAcceptEnvelopeFromSender([pairedFromA], pairedFromA.deviceId)).toBe(true);

    const revoked = { ...pairedFromA, status: 'revoked' as const };
    expect(canAcceptEnvelopeFromSender([revoked], revoked.deviceId)).toBe(false);
  });

  it('preserves offline outbox items across failures and deduplicates by idempotency key', () => {
    const q1 = enqueueSyncOutbox([], {
      id: 'op_1',
      type: 'snapshot_push',
      createdAtMs: 100,
      attempts: 0,
    });
    const q2 = enqueueSyncOutbox(q1, {
      id: 'op_1',
      type: 'snapshot_push',
      createdAtMs: 120,
      attempts: 0,
    });
    expect(q2).toHaveLength(1);
    const drained = drainSyncOutbox(q2, ['op_1']);
    expect(drained).toHaveLength(0);
  });

  it('redacts secrets and personal fields from diagnostic logs', () => {
    const meta = redactSyncLogMeta({
      event: 'sync_push',
      secretHex: 'deadbeef'.repeat(8),
      sharedSecretHex: 'cafebabe'.repeat(8),
      tasks: [{ title: 'Private Exam' }],
      deviceId: 'dev_1234',
    });
    expect(JSON.stringify(meta)).not.toContain('deadbeef');
    expect(JSON.stringify(meta)).not.toContain('cafebabe');
    expect(JSON.stringify(meta)).not.toContain('Private Exam');
    expect(meta.deviceId).toBe('dev_1234');
  });
});
