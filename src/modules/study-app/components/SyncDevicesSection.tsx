import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  ChevronDown,
  Copy,
  Image as ImageIcon,
  KeyRound,
  Laptop,
  QrCode,
  RefreshCw,
  ScanLine,
  Smartphone,
  Trash2,
  Unlink,
  Wifi,
  X,
} from 'lucide-react';
import { Switch } from '@astryxdesign/core/Switch';
import {
  appendSyncDiagnostic,
  buildPairedDeviceFromInvitation,
  createPairingInvitation,
  createSyncAttemptLimiter,
  drainSyncOutbox,
  enqueueSyncOutbox,
  formatShortCodeDisplay,
  loadSyncState,
  mergeSyncSnapshots,
  normalizeShortCode,
  parseAndValidatePairingCode,
  parseAndValidatePairingUri,
  saveSyncState,
} from '../sync/syncEngine';
import { executeSyncExchange } from '../sync/syncTransport';
import type {
  IPairingInvitation,
  ISyncSnapshotPayload,
  ISyncState,
  SyncConnectionStatus,
} from '../sync/syncTypes';
import { loadMusicLibraryState, saveMusicLibraryState } from '../storage/musicLibrary';
import { useStudyStore } from '../hooks/useStudyStore';
import { buttonClasses } from '@/shared/ui';

export interface ISyncDevicesSectionProps {
  showToast: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
}

interface IBarcodeDetectorInstance {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => IBarcodeDetectorInstance;

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === 'undefined') return null;
  const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  return typeof ctor === 'function' ? ctor : null;
}

const STATUS_LABELS: Record<SyncConnectionStatus, string> = {
  idle: 'Ready',
  invitation_created: 'Invitation ready',
  awaiting_confirmation: 'Awaiting confirmation',
  paired: 'Paired',
  initial_syncing: 'Initial sync…',
  synced: 'Synced',
  offline_queued: 'Offline · queued',
  failed: 'Needs attention',
};

export function SyncDevicesSection({ showToast }: ISyncDevicesSectionProps) {
  const { tasks, sessions, settings, applySyncedData } = useStudyStore();
  const [syncState, setSyncState] = useState<ISyncState>(() => loadSyncState());
  const [status, setStatus] = useState<SyncConnectionStatus>('idle');
  const [statusNote, setStatusNote] = useState<string>('');
  const [activeInvite, setActiveInvite] = useState<{
    invitation: IPairingInvitation;
    uri: string;
    shortCode: string;
    qrDataUrl: string;
  } | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);

  // Real camera QR scanner
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Join via short code or manual invitation string
  const [shortCodeInput, setShortCodeInput] = useState('');
  const [pasteInput, setPasteInput] = useState('');
  const [pendingApproval, setPendingApproval] = useState<IPairingInvitation | null>(null);
  const [pairError, setPairError] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const limiter = useMemo(() => createSyncAttemptLimiter(5, 60_000), []);

  const persist = useCallback((updater: (prev: ISyncState) => ISyncState) => {
    setSyncState((prev) => {
      const next = updater(prev);
      saveSyncState(next);
      return next;
    });
  }, []);

  const recordStatus = useCallback(
    (nextStatus: SyncConnectionStatus, event: string, meta?: Record<string, unknown>, note?: string) => {
      setStatus(nextStatus);
      if (note !== undefined) setStatusNote(note);
      persist((prev) => ({
        ...prev,
        diagnostics: appendSyncDiagnostic(prev.diagnostics, nextStatus, event, meta),
      }));
    },
    [persist],
  );

  const stopScanner = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraReady(false);
    setScannerOpen(false);
  }, []);

  useEffect(() => () => stopScanner(), [stopScanner]);

  useEffect(() => {
    if (!activeInvite) return;
    const tick = () => {
      const sec = Math.max(0, Math.ceil((activeInvite.invitation.expiresAtMs - Date.now()) / 1000));
      setRemainingSec(sec);
      if (sec === 0) {
        setActiveInvite(null);
        recordStatus('idle', 'invite_expired', undefined, 'Invitation expired. Generate a new one.');
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeInvite, recordStatus]);

  const buildLocalSnapshot = useCallback(async (): Promise<ISyncSnapshotPayload> => {
    const music = await loadMusicLibraryState();
    return {
      schemaVersion: 1,
      syncSpaceId: syncState.identity.syncSpaceId,
      senderDeviceId: syncState.identity.deviceId,
      sentAtMs: Date.now(),
      ...(syncState.preferences.syncTasks
        ? { tasks, taskTombstones: syncState.taskTombstones }
        : {}),
      ...(syncState.preferences.syncSessions ? { sessions } : {}),
      ...(syncState.preferences.syncSettings
        ? { settings, settingsUpdatedAtMs: syncState.settingsUpdatedAtMs }
        : {}),
      ...(syncState.preferences.syncPlaylists
        ? {
            playlists: music.playlists,
            favouriteIds: music.favouriteIds,
            recentIds: music.recentIds,
            customTrackRefs: music.customTracks.map(({ missingLocalFile: _unused, ...rest }) => rest),
          }
        : {}),
    };
  }, [
    sessions,
    settings,
    syncState.identity.deviceId,
    syncState.identity.syncSpaceId,
    syncState.preferences.syncPlaylists,
    syncState.preferences.syncSessions,
    syncState.preferences.syncSettings,
    syncState.preferences.syncTasks,
    syncState.settingsUpdatedAtMs,
    syncState.taskTombstones,
    tasks,
  ]);

  const runTwoWaySync = useCallback(
    async (overrideState?: ISyncState, isInitial = false) => {
      const current = overrideState ?? syncState;
      const activeDevices = current.pairedDevices.filter((d) => d.status === 'active');
      if (activeDevices.length === 0) {
        showToast('Connect a device first to synchronize.', 'warning');
        return;
      }

      const opId = `op_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const queuedState: ISyncState = {
        ...current,
        outbox: enqueueSyncOutbox(current.outbox, {
          id: opId,
          type: 'snapshot_push',
          createdAtMs: Date.now(),
          attempts: 1,
        }),
      };
      setSyncState(queuedState);
      saveSyncState(queuedState);

      const endpoint =
        current.preferences.localEndpointUrl.trim() || current.preferences.relayUrl.trim();
      recordStatus(
        isInitial ? 'initial_syncing' : 'initial_syncing',
        'sync_started',
        { deviceCount: activeDevices.length, hasEndpoint: Boolean(endpoint) },
        isInitial ? 'Running initial two-way sync…' : 'Synchronizing with paired devices…',
      );

      const localSnapshot = await buildLocalSnapshot();
      const result = await executeSyncExchange({
        endpointUrl: endpoint,
        state: queuedState,
        localSnapshot,
        opId,
      });

      if (result.revokedDeviceIds.length > 0) {
        persist((prev) => ({
          ...prev,
          pairedDevices: prev.pairedDevices.map((d) =>
            result.revokedDeviceIds.includes(d.deviceId) ? { ...d, status: 'revoked' } : d,
          ),
        }));
      }

      // Merge any real incoming snapshots into local storage without silent overwrites or duplicates.
      if (result.incomingSnapshots.length > 0) {
        let currentTasks = tasks;
        let currentSessions = sessions;
        let currentSettings = settings;
        let currentTombstones = queuedState.taskTombstones;
        let currentSettingsTs = queuedState.settingsUpdatedAtMs;
        const music = await loadMusicLibraryState();
        let currentPlaylists = music.playlists;
        let currentFavs = music.favouriteIds;
        let currentRecents = music.recentIds;
        let currentTracks = music.customTracks;

        for (const incoming of result.incomingSnapshots) {
          const merged = mergeSyncSnapshots(
            {
              tasks: currentTasks,
              taskTombstones: currentTombstones,
              sessions: currentSessions,
              settings: currentSettings,
              settingsUpdatedAtMs: currentSettingsTs,
              playlists: currentPlaylists,
              favouriteIds: currentFavs,
              recentIds: currentRecents,
              customTracks: currentTracks,
            },
            incoming,
          );
          currentTasks = merged.tasks;
          currentTombstones = merged.taskTombstones;
          currentSessions = merged.sessions;
          currentSettings = merged.settings;
          currentSettingsTs = merged.settingsUpdatedAtMs;
          currentPlaylists = merged.playlists;
          currentFavs = merged.favouriteIds;
          currentRecents = merged.recentIds;
          currentTracks = merged.customTracks;
        }

        await applySyncedData({
          tasks: currentTasks,
          sessions: currentSessions,
          settings: currentSettings,
        });
        await saveMusicLibraryState({
          playlists: currentPlaylists,
          favouriteIds: currentFavs,
          recentIds: currentRecents,
          customTracks: currentTracks,
        });
        persist((prev) => ({
          ...prev,
          taskTombstones: currentTombstones,
          settingsUpdatedAtMs: currentSettingsTs,
        }));
      }

      const now = Date.now();
      persist((prev) => ({
        ...prev,
        outbox: drainSyncOutbox(prev.outbox, result.ackedOpIds),
        lastSyncedAtMs: result.status === 'synced' ? now : prev.lastSyncedAtMs,
        pairedDevices:
          result.status === 'synced'
            ? prev.pairedDevices.map((d) =>
                d.status === 'active' ? { ...d, lastSyncedAtMs: now } : d,
              )
            : prev.pairedDevices,
        diagnostics: appendSyncDiagnostic(prev.diagnostics, result.status, 'sync_result', {
          acked: result.ackedOpIds.length,
          received: result.incomingSnapshots.length,
        }),
      }));

      setStatus(result.status);
      setStatusNote(result.message);
      showToast(result.message, result.status === 'synced' ? 'success' : 'warning');
    },
    [
      applySyncedData,
      buildLocalSnapshot,
      persist,
      recordStatus,
      sessions,
      settings,
      showToast,
      syncState,
      tasks,
    ],
  );

  const reviewPairingUri = useCallback(
    (rawUri: string): boolean => {
      if (!limiter.allow()) {
        setPairError('Too many attempts. Wait a minute before trying again.');
        return false;
      }
      setPairError(null);
      const result = parseAndValidatePairingUri(
        rawUri,
        syncState.consumedNonces,
        Date.now(),
        syncState.cancelledNonces,
      );
      if (!result.ok) {
        limiter.recordFailure();
        setPairError(result.error);
        return false;
      }
      if (result.invitation.deviceId === syncState.identity.deviceId) {
        setPairError('Cannot pair this device with itself.');
        return false;
      }
      limiter.reset();
      setPendingApproval(result.invitation);
      setActiveInvite(null);
      recordStatus(
        'awaiting_confirmation',
        'pair_review_opened',
        { peerPlatform: result.invitation.platform },
        'Confirm pairing below to join this sync space.',
      );
      return true;
    },
    [limiter, recordStatus, syncState.cancelledNonces, syncState.consumedNonces, syncState.identity.deviceId],
  );

  const handleJoinByShortCode = () => {
    if (!limiter.allow()) {
      setPairError('Too many failed attempts. Please wait a minute.');
      return;
    }
    setPairError(null);
    const cleaned = normalizeShortCode(shortCodeInput);
    if (cleaned.length < 5 || cleaned.length > 8) {
      setPairError('Enter the 8-character code shown on the other device.');
      return;
    }
    const result = parseAndValidatePairingCode(
      shortCodeInput,
      syncState.activeInvitations,
      syncState.consumedNonces,
      syncState.cancelledNonces,
    );
    if (!result.ok) {
      limiter.recordFailure();
      setPairError(result.error);
      recordStatus('failed', 'short_code_rejected', { remaining: limiter.remainingAttempts() });
      return;
    }
    limiter.reset();
    setPendingApproval(result.invitation);
    recordStatus(
      'awaiting_confirmation',
      'short_code_matched',
      { peerPlatform: result.invitation.platform },
      'Confirm pairing below to link both devices.',
    );
  };

  const handleGenerateInvite = async () => {
    stopScanner();
    setPairError(null);
    const relay = syncState.preferences.relayUrl || syncState.preferences.localEndpointUrl;
    const { invitation, uri, shortCode } = createPairingInvitation(
      syncState.identity,
      relay || undefined,
    );
    try {
      const qrDataUrl = await QRCode.toDataURL(uri, {
        width: 216,
        margin: 2,
        color: { dark: '#04090A', light: '#FFFFFF' },
      });
      setActiveInvite({ invitation, uri, shortCode, qrDataUrl });
      persist((prev) => ({
        ...prev,
        activeInvitations: [
          invitation,
          ...prev.activeInvitations.filter((i) => i.expiresAtMs > Date.now()),
        ].slice(0, 5),
      }));
      recordStatus(
        'invitation_created',
        'invite_created',
        { ttlMinutes: 5 },
        'Scan the QR code or enter the 8-character code on your other device.',
      );
    } catch {
      recordStatus('failed', 'qr_generate_failed', undefined, 'Could not generate QR code.');
    }
  };

  const handleCancelInvite = () => {
    if (activeInvite) {
      const nonce = activeInvite.invitation.nonce;
      persist((prev) => ({
        ...prev,
        activeInvitations: prev.activeInvitations.filter((i) => i.nonce !== nonce),
        cancelledNonces: [...prev.cancelledNonces, nonce].slice(-50),
      }));
    }
    setActiveInvite(null);
    recordStatus('idle', 'invite_cancelled', undefined, 'Invitation cancelled.');
  };

  const handleOpenScanner = async () => {
    setActiveInvite(null);
    setPairError(null);
    setScannerError(null);
    setScannerOpen(true);

    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerError('Camera access is unavailable. Upload a QR image or use the pairing code.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
        setCameraReady(true);
      }

      const Detector = getBarcodeDetectorCtor();
      if (!Detector) {
        setScannerError(
          'Live scanning is unsupported on this WebView version. Tap "Choose QR image" or enter the code manually.',
        );
        return;
      }

      const detector = new Detector({ formats: ['qr_code'] });
      scanTimerRef.current = window.setInterval(() => {
        const el = videoRef.current;
        if (!el || el.readyState < 2) return;
        void detector
          .detect(el)
          .then((codes) => {
            const found = codes.find((c) => typeof c.rawValue === 'string' && c.rawValue.trim().length > 0);
            if (!found?.rawValue) return;
            if (reviewPairingUri(found.rawValue.trim())) {
              stopScanner();
            }
          })
          .catch(() => {
            // Transient frame failure.
          });
      }, 350);
    } catch {
      setScannerError('Camera permission denied or no camera found. Choose a QR image instead.');
    }
  };

  const handleScanImageFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const Detector = getBarcodeDetectorCtor();
    if (!Detector) {
      setScannerError('QR image reading is unsupported here. Paste the pairing code in Advanced.');
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new Detector({ formats: ['qr_code'] });
      const codes = await detector.detect(bitmap);
      bitmap.close?.();
      const found = codes.find((c) => typeof c.rawValue === 'string' && c.rawValue.trim().length > 0);
      if (!found?.rawValue) {
        setScannerError('No QR code found in that image.');
        return;
      }
      if (reviewPairingUri(found.rawValue.trim())) {
        stopScanner();
      }
    } catch {
      setScannerError('Could not read a QR code from that image.');
    }
  };

  const handleApprovePairing = () => {
    if (!pendingApproval) return;
    const newDevice = buildPairedDeviceFromInvitation(pendingApproval);
    const nextState: ISyncState = {
      ...syncState,
      identity: {
        ...syncState.identity,
        syncSpaceId: pendingApproval.syncSpaceId,
      },
      pairedDevices: [
        newDevice,
        ...syncState.pairedDevices.filter((d) => d.deviceId !== newDevice.deviceId),
      ],
      consumedNonces: [...syncState.consumedNonces, pendingApproval.nonce].slice(-50),
      activeInvitations: syncState.activeInvitations.filter((i) => i.nonce !== pendingApproval.nonce),
      preferences: pendingApproval.relayUrl && !syncState.preferences.relayUrl
        ? { ...syncState.preferences, relayUrl: pendingApproval.relayUrl }
        : syncState.preferences,
      diagnostics: appendSyncDiagnostic(syncState.diagnostics, 'paired', 'device_paired', {
        peerPlatform: newDevice.platform,
        syncSpaceId: newDevice.syncSpaceId,
      }),
    };
    setSyncState(nextState);
    saveSyncState(nextState);
    setPendingApproval(null);
    setPasteInput('');
    setShortCodeInput('');
    setStatus('paired');
    setStatusNote(`Linked with ${newDevice.deviceName}. Starting initial sync…`);
    void runTwoWaySync(nextState, true);
  };

  const handleRemoveDevice = (deviceId: string) => {
    persist((prev) => ({
      ...prev,
      pairedDevices: prev.pairedDevices.map((d) =>
        d.deviceId === deviceId ? { ...d, status: 'revoked' } : d,
      ),
      diagnostics: appendSyncDiagnostic(prev.diagnostics, 'idle', 'device_revoked'),
    }));
    showToast('Device revoked. Future sync requests from it will be rejected.', 'neutral');
  };

  const handleDisconnectAll = () => {
    persist((prev) => ({
      ...prev,
      pairedDevices: [],
      diagnostics: appendSyncDiagnostic(prev.diagnostics, 'idle', 'all_disconnected'),
    }));
    setActiveInvite(null);
    stopScanner();
    setStatus('idle');
    setStatusNote('');
    showToast('Disconnected all paired devices.', 'neutral');
  };

  const activeDevices = syncState.pairedDevices.filter((d) => d.status === 'active');
  const formatTime = (ms: number | null) =>
    ms
      ? new Date(ms).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Never';

  return (
    <div className="space-y-5">
      {/* Status & identity header */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--ink-primary)]">Thermometer Sync</p>
            <p className="text-xs text-[var(--ink-muted)]">
              {syncState.identity.deviceName} · Space {syncState.identity.syncSpaceId.slice(4, 12)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
            <Wifi className="h-3 w-3 text-[var(--accent-teal)]" aria-hidden="true" />
            {STATUS_LABELS[status]}
          </span>
        </div>

        {statusNote ? (
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">{statusNote}</p>
        ) : (
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Account-free sync. Pair devices with a QR code or 8-character invitation code.
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
          <span>
            Last sync: {formatTime(syncState.lastSyncedAtMs)}
            {syncState.outbox.length > 0 ? ` · ${syncState.outbox.length} queued` : ''}
          </span>
          <button
            type="button"
            onClick={() => void runTwoWaySync()}
            className="inline-flex items-center gap-1 font-medium text-[var(--accent-teal)] hover:opacity-80"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Sync Now
          </button>
        </div>
      </div>

      {/* Clear two-path pairing actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">Connect another device</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Create a temporary QR code and 8-character pairing code to share.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleGenerateInvite()}
            className={`mt-3 w-full ${buttonClasses({ variant: 'primary', size: 'sm' })}`}
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            Generate QR & code
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">Connect to an existing device</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Scan the QR code or enter the 8-character code shown on your other device.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (scannerOpen ? stopScanner() : void handleOpenScanner())}
            className={`mt-3 w-full ${buttonClasses({ variant: 'secondary', size: 'sm' })}`}
          >
            <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
            {scannerOpen ? 'Close Scanner' : 'Scan QR Code'}
          </button>
        </div>
      </div>

      {/* Short 8-char code entry */}
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="sync-short-code">
          Enter 8-character pairing code
        </label>
        <input
          id="sync-short-code"
          type="text"
          value={shortCodeInput}
          onChange={(e) => {
            setShortCodeInput(e.target.value.toUpperCase());
            setPairError(null);
          }}
          placeholder="XXXX-XXXX"
          maxLength={10}
          className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-xs tracking-[0.12em] text-[var(--ink-primary)] uppercase placeholder:tracking-normal placeholder:text-[var(--ink-muted)]"
        />
        <button
          type="button"
          onClick={handleJoinByShortCode}
          className={buttonClasses({ variant: 'secondary', size: 'sm' })}
        >
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          Join
        </button>
      </div>

      {/* Live QR Camera Scanner */}
      {scannerOpen ? (
        <div className="rounded-xl border border-[var(--border-teal)] bg-[var(--bg-well)]/90 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              <p className="text-xs font-medium text-[var(--ink-primary)]">
                Point camera at Thermometer QR code
              </p>
            </div>
            <button
              type="button"
              onClick={stopScanner}
              aria-label="Close QR scanner"
              className="rounded-md p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
            <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
            {cameraReady ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-6 rounded-xl border-2 border-[var(--accent-teal)]/80"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[var(--ink-muted)]">
                {scannerError ? 'Camera unavailable' : 'Starting camera…'}
              </div>
            )}
          </div>

          {scannerError ? (
            <p className="mt-2.5 text-center text-[11px] leading-relaxed text-[var(--ink-muted)]">
              {scannerError}
            </p>
          ) : null}

          <div className="mt-3 flex justify-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleScanImageFile(e)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Choose QR image
            </button>
          </div>
        </div>
      ) : null}

      {/* Active invitation (QR + 8-char human-friendly code) */}
      {activeInvite ? (
        <div className="rounded-xl border border-[var(--border-teal)] bg-[var(--bg-well)]/80 p-4 text-center">
          <p className="text-xs font-medium text-[var(--ink-primary)]">
            Scan QR code or enter this code
          </p>
          <img
            src={activeInvite.qrDataUrl}
            alt="Device pairing QR code"
            width={176}
            height={176}
            className="mx-auto mt-3 rounded-lg bg-white p-1"
          />
          <p className="mt-3 font-mono text-lg font-semibold tracking-[0.2em] text-[var(--accent-teal)]">
            {formatShortCodeDisplay(activeInvite.shortCode)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
            Expires in {Math.floor(remainingSec / 60)}:{String(remainingSec % 60).padStart(2, '0')} · Single use
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(formatShortCodeDisplay(activeInvite.shortCode));
                showToast('Pairing code copied.', 'success');
              }}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy code
            </button>
            <button
              type="button"
              onClick={() => void handleGenerateInvite()}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Regenerate
            </button>
            <button
              type="button"
              onClick={handleCancelInvite}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {/* Confirmation dialog */}
      {pendingApproval ? (
        <div className="rounded-xl border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] p-4">
          <p className="text-xs font-medium text-[var(--ink-primary)]">
            Confirm linking with {pendingApproval.deviceName} ({pendingApproval.platform})?
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--ink-secondary)]">
            Shared space: {pendingApproval.syncSpaceId}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleApprovePairing}
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Approve & link
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingApproval(null);
                recordStatus('idle', 'pair_declined', undefined, 'Pairing declined.');
              }}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {pairError ? (
        <p className="rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-soft)] px-3 py-2 text-xs text-[var(--status-danger)]">
          {pairError}
        </p>
      ) : null}

      {/* Paired devices list */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium text-[var(--ink-primary)]">
            Paired Devices ({activeDevices.length})
          </h3>
          {activeDevices.length > 0 ? (
            <button
              type="button"
              onClick={handleDisconnectAll}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--status-danger)]"
            >
              <Unlink className="h-3 w-3" aria-hidden="true" />
              Disconnect all
            </button>
          ) : null}
        </div>

        {activeDevices.length === 0 ? (
          <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/40 p-3 text-xs text-[var(--ink-muted)]">
            No paired devices yet. Generate an invitation or scan a QR code above.
          </p>
        ) : (
          activeDevices.map((dev) => (
            <div
              key={dev.deviceId}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {dev.platform === 'android' ? (
                  <Smartphone className="h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                ) : (
                  <Laptop className="h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                    {dev.deviceName}
                  </p>
                  <p className="truncate text-[10px] text-[var(--ink-muted)]">
                    {dev.platform} · Last sync: {formatTime(dev.lastSyncedAtMs)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Revoke ${dev.deviceName}`}
                onClick={() => handleRemoveDevice(dev.deviceId)}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Sync preferences */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-xs font-medium text-[var(--ink-primary)]">What to sync</h3>
        {(
          [
            ['syncTasks', 'Tasks & schedules'],
            ['syncSessions', 'Focus history & analytics'],
            ['syncSettings', 'Themes & settings'],
            ['syncPlaylists', 'Playlists & favourites (metadata only)'],
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <Switch
              label={label}
              value={syncState.preferences[key]}
              onChange={(checked: boolean) =>
                persist((prev) => ({
                  ...prev,
                  preferences: { ...prev.preferences, [key]: checked },
                }))
              }
            />
          </div>
        ))}
        <p className="text-[11px] leading-5 text-[var(--ink-muted)]">
          Local Wi-Fi endpoints only work when both devices share the same network. For syncing across different networks, configure a self-hosted encrypted wss:// relay under Advanced.
        </p>
      </div>

      {/* Collapsible advanced transport & redacted diagnostics */}
      <div className="border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          aria-expanded={advancedOpen}
          className="flex w-full items-center justify-between py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        >
          <span>Advanced (transport URL, full URI & diagnostics)</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${advancedOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {advancedOpen ? (
          <div className="mt-3 space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/50 p-3.5">
            <div className="space-y-1.5">
              <label htmlFor="sync-pair-code" className="block text-[11px] text-[var(--ink-muted)]">
                Paste full QR invitation URI
              </label>
              <div className="flex gap-2">
                <input
                  id="sync-pair-code"
                  type="text"
                  value={pasteInput}
                  onChange={(e) => {
                    setPasteInput(e.target.value);
                    setPairError(null);
                  }}
                  placeholder="thermometer-sync://pair?d=..."
                  className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                />
                <button
                  type="button"
                  onClick={() => reviewPairingUri(pasteInput)}
                  className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                >
                  Review
                </button>
              </div>
            </div>

            <label className="block text-[11px] text-[var(--ink-muted)]">
              Local Wi-Fi endpoint (same network only, ws://)
              <input
                type="text"
                value={syncState.preferences.localEndpointUrl}
                onChange={(e) =>
                  persist((prev) => ({
                    ...prev,
                    preferences: { ...prev.preferences, localEndpointUrl: e.target.value },
                  }))
                }
                placeholder="ws://192.168.x.x:8787"
                className="mt-1 h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs text-[var(--ink-primary)]"
              />
            </label>

            <label className="block text-[11px] text-[var(--ink-muted)]">
              Encrypted relay URL (cross-network, self-hosted wss://)
              <input
                type="text"
                value={syncState.preferences.relayUrl}
                onChange={(e) =>
                  persist((prev) => ({
                    ...prev,
                    preferences: { ...prev.preferences, relayUrl: e.target.value },
                  }))
                }
                placeholder="wss://sync.your-domain.example"
                className="mt-1 h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs text-[var(--ink-primary)]"
              />
            </label>

            {syncState.diagnostics.length > 0 ? (
              <div className="space-y-1 border-t border-[var(--border-subtle)] pt-3">
                <p className="text-[11px] font-medium text-[var(--ink-secondary)]">
                  Recent diagnostics (redacted)
                </p>
                <ul className="max-h-32 space-y-1 overflow-y-auto font-mono text-[10px] text-[var(--ink-muted)]">
                  {syncState.diagnostics.slice(0, 8).map((entry) => (
                    <li key={entry.id}>
                      {new Date(entry.atMs).toLocaleTimeString()} · {entry.status} · {entry.event}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
