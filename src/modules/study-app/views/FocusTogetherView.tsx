import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Copy,
  LogOut,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  MonitorOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Settings2,
  Smile,
  Square,
  Users,
} from 'lucide-react';

import {
  ROOM_CAPACITY_OPTIONS,
  buildTogetherSessionRecord,
  canJoinRoom,
  createTogetherRoom,
  validateChatMessage,
  type ITogetherRoom,
} from '../engine/together';
import { putSession } from '../storage/db';
import { formatCountdown } from '../engine/timer';
import { useStudyStore } from '../hooks/useStudyStore';
import { MinimalBottomControls } from '../components/MinimalBottomControls';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import type { TimerKind } from '../types/domain';

const CHAT_EMOJIS = [
  '👍', '🔥', '🎯', '✅', '💪',
  '📚', '☕', '🧠', '⏳', '✨',
  '😄', '🙌', '👏', '🤝', '❤️',
  '😭', '🥀', '🎧', '💡', '🚀',
] as const;

function createParticipantId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `user_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `user_${Math.random().toString(36).slice(2, 10)}`;
}

type Screen = 'home' | 'create' | 'join' | 'room';

export function FocusTogetherView() {
  const { showToast, focusMode, exitFocusMode, isFullscreen, fullscreenSupported } = useStudyStore();
  const [screen, setScreen] = useState<Screen>('home');
  const [displayName, setDisplayName] = useState('Guest');
  const [localId] = useState(createParticipantId);

  // Create form
  const [roomName, setRoomName] = useState('');
  const [maxParticipants, setMaxParticipants] = useState<number>(4);
  const [allowVoice, setAllowVoice] = useState(true);
  const [allowVideo, setAllowVideo] = useState(true);
  const [allowScreenShare, setAllowScreenShare] = useState(true);

  // Join form
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  // Active room
  const [room, setRoom] = useState<ITogetherRoom | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [reactingMessageId, setReactingMessageId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Real, live-ticking room Pomodoro timer state
  const [timerMode, setTimerMode] = useState<TimerKind>('focus');
  const [durations, setDurations] = useState({ focus: 25, 'short-break': 5, 'long-break': 15 });
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const [timerStatus, setTimerStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [remainingMs, setRemainingMs] = useState(25 * 60_000);
  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);
  const endAtMsRef = useRef<number | null>(null);

  // Media streams (always stopped cleanly on leave)
  const [micOn, setMicOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  const stopAllMedia = () => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    setMicOn(false);
    setCameraOn(false);
    setScreenSharing(false);
  };

  useEffect(() => () => stopAllMedia(), []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room?.messages.length]);

  // Smooth, accurate live countdown using real timestamps
  useEffect(() => {
    if (timerStatus !== 'running' || endAtMsRef.current === null) return;
    const tick = () => {
      const target = endAtMsRef.current;
      if (target === null) return;
      const next = Math.max(0, target - Date.now());
      setRemainingMs(next);
      if (next === 0) {
        setTimerStatus('idle');
        endAtMsRef.current = null;
        if (room && sessionStartMs) {
          const me = room.participants.find((p) => p.id === localId);
          const now = Date.now();
          const record = buildTogetherSessionRecord({
            room,
            timer: {
              sessionId: `${sessionStartMs.toString(36)}`,
              roomId: room.id,
              kind: timerMode,
              durationMs: durations[timerMode] * 60_000,
              startedAtMs: sessionStartMs,
              endsAtMs: now,
              state: 'ended',
              initiatedBy: localId,
            },
            participantJoinedAtMs: me?.joinedAtMs ?? sessionStartMs,
            endedAtMs: now,
            completed: true,
          });
          if (record.durationMs > 0) void putSession(record);
          showToast(
            timerMode === 'focus'
              ? 'Focus session complete! Saved to local history.'
              : 'Break complete!',
            'success',
          );
        }
        setSessionStartMs(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [durations, localId, room, sessionStartMs, showToast, timerMode, timerStatus]);

  const switchTimerMode = (nextMode: TimerKind) => {
    setTimerMode(nextMode);
    setTimerStatus('idle');
    endAtMsRef.current = null;
    setSessionStartMs(null);
    setRemainingMs(durations[nextMode] * 60_000);
  };

  const startOrResumeTimer = () => {
    const now = Date.now();
    const baseMs = remainingMs > 0 ? remainingMs : durations[timerMode] * 60_000;
    if (timerStatus === 'idle') {
      setSessionStartMs(now);
    }
    endAtMsRef.current = now + baseMs;
    setRemainingMs(baseMs);
    setTimerStatus('running');
  };

  const pauseTimer = () => {
    if (endAtMsRef.current !== null) {
      setRemainingMs(Math.max(0, endAtMsRef.current - Date.now()));
    }
    endAtMsRef.current = null;
    setTimerStatus('paused');
  };

  const resetTimer = () => {
    endAtMsRef.current = null;
    setSessionStartMs(null);
    setTimerStatus('idle');
    setRemainingMs(durations[timerMode] * 60_000);
  };

  const endAndSaveTimer = () => {
    if (room && sessionStartMs) {
      const me = room.participants.find((p) => p.id === localId);
      const now = Date.now();
      const record = buildTogetherSessionRecord({
        room,
        timer: {
          sessionId: `${sessionStartMs.toString(36)}`,
          roomId: room.id,
          kind: timerMode,
          durationMs: durations[timerMode] * 60_000,
          startedAtMs: sessionStartMs,
          endsAtMs: now,
          state: 'ended',
          initiatedBy: localId,
        },
        participantJoinedAtMs: me?.joinedAtMs ?? sessionStartMs,
        endedAtMs: now,
        completed: remainingMs === 0,
      });
      if (record.durationMs > 0) {
        void putSession(record);
        showToast('Session saved to your local history.', 'success');
      }
    }
    resetTimer();
  };

  const updateDuration = (kind: TimerKind, mins: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(mins)));
    setDurations((prev) => ({ ...prev, [kind]: clamped }));
    if (timerMode === kind && timerStatus === 'idle') {
      setRemainingMs(clamped * 60_000);
    }
  };

  const handleCreateRoom = () => {
    const created = createTogetherRoom({
      creatorId: localId,
      creatorName: displayName || 'Host',
      settings: {
        name: roomName,
        maxParticipants,
        isPrivate: true,
        allowVoice,
        allowVideo,
        allowScreenShare,
      },
    });
    setRoom(created);
    setRemainingMs(durations.focus * 60_000);
    setScreen('room');
    showToast(`Room ${created.code} created.`, 'success');
  };

  const handleJoinRoom = () => {
    setJoinError(null);
    const check = canJoinRoom(room, joinCode);
    if (!check.ok) {
      setJoinError(check.error);
      return;
    }
    setScreen('room');
  };

  const handleLeaveRoom = () => {
    stopAllMedia();
    resetTimer();
    setRoom(null);
    setScreen('home');
  };

  const toggleMic = async () => {
    if (!room?.settings.allowVoice) return;
    if (micOn) {
      mediaStreamRef.current?.getAudioTracks().forEach((t) => t.stop());
      setMicOn(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Microphone API is unavailable in this environment.', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setMicOn(true);
    } catch {
      showToast('Microphone permission denied or no mic found.', 'warning');
    }
  };

  const toggleCamera = async () => {
    if (!room?.settings.allowVideo) return;
    if (cameraOn) {
      mediaStreamRef.current?.getVideoTracks().forEach((t) => t.stop());
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      setCameraOn(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Camera API is unavailable in this environment.', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      mediaStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch {
      showToast('Camera permission denied or no camera found.', 'warning');
    }
  };

  const toggleScreenShare = async () => {
    if (!room?.settings.allowScreenShare) return;
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      showToast('Screen sharing is unavailable in this environment.', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenSharing(false);
        screenStreamRef.current = null;
      });
      setScreenSharing(true);
    } catch {
      showToast('Screen share cancelled or permission denied.', 'warning');
    }
  };

  const sendMessage = () => {
    if (!room) return;
    const check = validateChatMessage(chatInput);
    if (!check.ok) {
      showToast(check.error, 'warning');
      return;
    }
    setRoom({
      ...room,
      messages: [
        ...room.messages,
        {
          id: `msg_${Date.now().toString(36)}`,
          senderId: localId,
          senderName: displayName || 'Host',
          text: check.text,
          sentAtMs: Date.now(),
          reactions: {},
        },
      ],
    });
    setChatInput('');
    setShowEmojiPicker(false);
  };

  const toggleReaction = (messageId: string, emoji: string) => {
    if (!room) return;
    setRoom({
      ...room,
      messages: room.messages.map((m) => {
        if (m.id !== messageId) return m;
        const nextReactions = { ...(m.reactions ?? {}) };
        const users = nextReactions[emoji] ?? [];
        if (users.includes(localId)) {
          const filtered = users.filter((id) => id !== localId);
          if (filtered.length === 0) delete nextReactions[emoji];
          else nextReactions[emoji] = filtered;
        } else {
          nextReactions[emoji] = [...users, localId];
        }
        return { ...m, reactions: nextReactions };
      }),
    });
    setReactingMessageId(null);
  };

  if (screen === 'home') {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-16">
        <div className="text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
            <Users className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
            Focus Together
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Private coworking rooms with shared timers, chat, voice, camera, and screen sharing.
            No account required.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setScreen('create')}
              className={buttonClasses({ variant: 'primary', size: 'lg' })}
            >
              Create Room
            </button>
            <button
              type="button"
              onClick={() => setScreen('join')}
              className={buttonClasses({ variant: 'secondary', size: 'lg' })}
            >
              Join Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'create') {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h1 className="text-xl font-semibold text-[var(--ink-primary)]">Create Room</h1>
          <div className="mt-5 space-y-4">
            <label className="block text-xs text-[var(--ink-secondary)]">
              Your display name
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </label>
            <label className="block text-xs text-[var(--ink-secondary)]">
              Room name (optional)
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Quiet Study Room"
                className="mt-1 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </label>
            <div>
              <p className="text-xs text-[var(--ink-secondary)]">Max participants</p>
              <div className="mt-1.5 flex gap-2">
                {ROOM_CAPACITY_OPTIONS.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setMaxParticipants(cap)}
                    className={cn(
                      'h-9 flex-1 rounded-lg border text-xs font-medium',
                      maxParticipants === cap
                        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-muted)]',
                    )}
                  >
                    {cap}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--ink-secondary)]">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={allowVoice} onChange={(e) => setAllowVoice(e.target.checked)} />
                Allow voice
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={allowVideo} onChange={(e) => setAllowVideo(e.target.checked)} />
                Allow video
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={allowScreenShare} onChange={(e) => setAllowScreenShare(e.target.checked)} />
                Allow screen sharing
              </label>
            </div>
          </div>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={handleCreateRoom}
              className={buttonClasses({ variant: 'primary', size: 'md', className: 'flex-1' })}
            >
              Create & Enter
            </button>
            <button
              type="button"
              onClick={() => setScreen('home')}
              className={buttonClasses({ variant: 'secondary', size: 'md' })}
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'join') {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h1 className="text-xl font-semibold text-[var(--ink-primary)]">Join Room</h1>
          <div className="mt-4 space-y-4">
            <label className="block text-xs text-[var(--ink-secondary)]">
              Temporary display name
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </label>
            <label className="block text-xs text-[var(--ink-secondary)]">
              Room code
              <input
                type="text"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value);
                  setJoinError(null);
                }}
                placeholder="TM-XXXX-XXXX"
                className="mt-1 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-sm text-[var(--ink-primary)]"
              />
            </label>
            {joinError ? <p className="text-xs text-[var(--status-danger)]">{joinError}</p> : null}
          </div>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={handleJoinRoom}
              className={buttonClasses({ variant: 'primary', size: 'md', className: 'flex-1' })}
            >
              Join
            </button>
            <button
              type="button"
              onClick={() => setScreen('home')}
              className={buttonClasses({ variant: 'secondary', size: 'md' })}
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!room) return null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-5 pt-16 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--ink-primary)]">{room.settings.name}</h1>
          <p className="font-mono text-xs text-[var(--ink-muted)]">
            Code: {room.code} · {room.participants.length}/{room.settings.maxParticipants} participants
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(room.code);
              showToast('Room code copied.', 'success');
            }}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy code
          </button>
          <button
            type="button"
            onClick={handleLeaveRoom}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Leave
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Shared Room Pomodoro Timer + Participants + Media */}
        <div className="space-y-4 lg:col-span-8">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
            {/* Mode selector + settings gear */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(
                [
                  ['focus', 'Focus'],
                  ['short-break', 'Short break'],
                  ['long-break', 'Long break'],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => switchTimerMode(kind)}
                  className={cn(
                    'h-8 rounded-lg border px-3 text-xs font-medium transition-colors',
                    timerMode === kind
                      ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
                  )}
                >
                  {label} · {durations[kind]}m
                </button>
              ))}
              <button
                type="button"
                aria-label="Adjust room timer durations"
                onClick={() => setShowTimerSettings((s) => !s)}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
                  showTimerSettings
                    ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                )}
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {showTimerSettings ? (
              <div className="mx-auto mt-4 grid max-w-md grid-cols-3 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-3 text-left">
                {(
                  [
                    ['focus', 'Focus (m)'],
                    ['short-break', 'Short (m)'],
                    ['long-break', 'Long (m)'],
                  ] as const
                ).map(([kind, label]) => (
                  <label key={kind} className="flex flex-col gap-1">
                    <span className="text-[10px] text-[var(--ink-muted)]">{label}</span>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={durations[kind]}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) updateDuration(kind, val);
                      }}
                      className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-xs text-[var(--ink-primary)]"
                    />
                  </label>
                ))}
              </div>
            ) : null}

            <p className="mt-5 font-mono text-6xl font-medium tracking-[-0.04em] text-[var(--ink-primary)] tabular-nums">
              {formatCountdown(remainingMs)}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)] capitalize">
              {timerStatus === 'running'
                ? `${timerMode.replace('-', ' ')} running`
                : timerStatus === 'paused'
                  ? 'Paused'
                  : 'Ready'}
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {timerStatus === 'running' ? (
                <button
                  type="button"
                  onClick={pauseTimer}
                  className={buttonClasses({ variant: 'primary', size: 'md', className: 'min-w-[120px]' })}
                >
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  Pause
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startOrResumeTimer}
                  className={buttonClasses({ variant: 'primary', size: 'md', className: 'min-w-[120px]' })}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  {timerStatus === 'paused' ? 'Resume' : 'Start'}
                </button>
              )}
              {timerStatus !== 'idle' ? (
                <>
                  <button
                    type="button"
                    onClick={resetTimer}
                    className={buttonClasses({ variant: 'secondary', size: 'md' })}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={endAndSaveTimer}
                    className={buttonClasses({ variant: 'secondary', size: 'md' })}
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                    End & save
                  </button>
                </>
              ) : null}
            </div>
          </div>

          {/* Participants grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {room.participants.map((p) => (
              <div
                key={p.id}
                className="flex flex-col items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-sm font-medium text-[var(--ink-primary)]">
                  {p.displayName.slice(0, 1).toUpperCase()}
                </span>
                <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                  {p.displayName} {p.isCreator ? '· Host' : ''}
                </p>
                {p.id === localId && cameraOn ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-24 w-full rounded-lg bg-black object-cover"
                  />
                ) : null}
              </div>
            ))}
          </div>

          {/* Media controls */}
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <button
              type="button"
              disabled={!room.settings.allowVoice}
              onClick={() => void toggleMic()}
              className={buttonClasses({ variant: micOn ? 'primary' : 'secondary', size: 'sm' })}
            >
              {micOn ? <Mic className="h-3.5 w-3.5" aria-hidden="true" /> : <MicOff className="h-3.5 w-3.5" aria-hidden="true" />}
              {micOn ? 'Mic on' : 'Mic off'}
            </button>
            <button
              type="button"
              disabled={!room.settings.allowVideo}
              onClick={() => void toggleCamera()}
              className={buttonClasses({ variant: cameraOn ? 'primary' : 'secondary', size: 'sm' })}
            >
              {cameraOn ? <Camera className="h-3.5 w-3.5" aria-hidden="true" /> : <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />}
              {cameraOn ? 'Camera on' : 'Camera off'}
            </button>
            <button
              type="button"
              disabled={!room.settings.allowScreenShare}
              onClick={() => void toggleScreenShare()}
              className={buttonClasses({ variant: screenSharing ? 'primary' : 'secondary', size: 'sm' })}
            >
              {screenSharing ? <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> : <MonitorOff className="h-3.5 w-3.5" aria-hidden="true" />}
              {screenSharing ? 'Sharing' : 'Share screen'}
            </button>
          </div>
        </div>

        {/* Room Chat */}
        <div className="flex h-[440px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-4">
          <div className="border-b border-[var(--border-subtle)] px-4 py-3 text-xs font-medium text-[var(--ink-primary)]">
            Room chat
          </div>
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
            {room.messages.length === 0 ? (
              <p className="text-center text-xs text-[var(--ink-muted)]">
                No messages yet. Say hello to start.
              </p>
            ) : (
              room.messages.map((m) => {
                const reactionEntries = Object.entries(m.reactions ?? {});
                const isReacting = reactingMessageId === m.id;
                return (
                  <div key={m.id} className="group space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] text-[var(--ink-muted)]">
                        <strong className="font-medium text-[var(--ink-secondary)]">
                          {m.senderName}
                        </strong>{' '}
                        ·{' '}
                        {new Date(m.sentAtMs).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      <button
                        type="button"
                        aria-label="React to message"
                        onClick={() => setReactingMessageId(isReacting ? null : m.id)}
                        className="rounded p-0.5 text-[var(--ink-muted)] opacity-60 transition-opacity hover:text-[var(--ink-primary)] hover:opacity-100"
                      >
                        <Smile className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-[var(--ink-primary)]">{m.text}</p>
                    {reactionEntries.length > 0 ? (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {reactionEntries.map(([emoji, users]) => {
                          const mine = users.includes(localId);
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => toggleReaction(m.id, emoji)}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] transition-colors',
                                mine
                                  ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                              )}
                            >
                              <span>{emoji}</span>
                              <span className="font-mono text-[10px]">{users.length}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                    {isReacting ? (
                      <div className="grid grid-cols-5 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-1.5">
                        {CHAT_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => toggleReaction(m.id, emoji)}
                            className="flex h-7 items-center justify-center rounded-md text-sm hover:bg-[var(--accent-teal-soft)]"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>
          {showEmojiPicker ? (
            <div className="grid grid-cols-5 gap-1 border-t border-[var(--border-subtle)] bg-[var(--bg-well)]/80 p-2">
              {CHAT_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setChatInput((prev) => `${prev}${emoji}`)}
                  className="flex h-8 items-center justify-center rounded-md text-base hover:bg-[var(--accent-teal-soft)]"
                >
                  {emoji}
                </button>
              ))}
            </div>
          ) : null}
          <div className="flex gap-1.5 border-t border-[var(--border-subtle)] p-3">
            <button
              type="button"
              aria-label="Toggle emoji picker"
              aria-pressed={showEmojiPicker}
              onClick={() => setShowEmojiPicker((v) => !v)}
              className={cn(
                'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors',
                showEmojiPicker
                  ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                  : 'border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              )}
            >
              <Smile className="h-4 w-4" aria-hidden="true" />
            </button>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendMessage();
              }}
              placeholder="Write a message..."
              className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-xs text-[var(--ink-primary)]"
            />
            <button
              type="button"
              onClick={sendMessage}
              aria-label="Send message"
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      {focusMode ? (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => void exitFocusMode()}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Exit Focus Mode
          </button>
          <p className="text-[11px] text-[var(--ink-muted)]">
            {isFullscreen
              ? 'Press Escape to exit fullscreen and Focus Mode'
              : fullscreenSupported
                ? 'Press Escape to exit Focus Mode'
                : 'Fullscreen unavailable in this browser; distraction-reduced view active'}
          </p>
        </div>
      ) : (
        <MinimalBottomControls />
      )}
    </div>
  );
}
