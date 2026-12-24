import type {
  IFocusSessionRecord,
  ISessionLabel,
  ITimerState,
  TimerKind,
} from '../types/domain';

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createIdleTimer(params: {
  kind: TimerKind;
  durationMinutes: number;
  label?: ISessionLabel;
  linkedTaskId?: string | null;
}): ITimerState {
  const durationMs = Math.max(1, Math.round(params.durationMinutes)) * 60_000;
  return {
    status: 'idle',
    kind: params.kind,
    durationMs,
    sessionStartedAtMs: null,
    segmentStartedAtMs: null,
    endsAtMs: null,
    remainingMs: durationMs,
    elapsedBeforePauseMs: 0,
    label: params.label ?? { subject: '', task: '' },
    linkedTaskId: params.linkedTaskId ?? null,
    completedAtMs: null,
    sessionId: null,
  };
}

export function startTimer(state: ITimerState, nowMs: number): ITimerState {
  if (state.status === 'running') return state;
  const durationMs = state.durationMs;
  return {
    ...state,
    status: 'running',
    sessionStartedAtMs: nowMs,
    segmentStartedAtMs: nowMs,
    endsAtMs: nowMs + durationMs,
    remainingMs: durationMs,
    elapsedBeforePauseMs: 0,
    completedAtMs: null,
    sessionId: generateId('ses'),
  };
}

export function getRemainingMs(state: ITimerState, nowMs: number): number {
  if (state.status === 'running' && state.endsAtMs !== null) {
    return Math.max(0, state.endsAtMs - nowMs);
  }
  if (state.status === 'completed') return 0;
  return Math.max(0, state.remainingMs);
}

export function getElapsedMs(state: ITimerState, nowMs: number): number {
  if (state.status === 'completed') {
    return state.durationMs;
  }
  if (state.status === 'running' && state.segmentStartedAtMs !== null) {
    const segElapsed = Math.max(0, nowMs - state.segmentStartedAtMs);
    return Math.min(state.durationMs, state.elapsedBeforePauseMs + segElapsed);
  }
  return Math.min(state.durationMs, state.elapsedBeforePauseMs);
}

export function pauseTimer(state: ITimerState, nowMs: number): ITimerState {
  if (state.status !== 'running') return state;
  const remainingMs = getRemainingMs(state, nowMs);
  if (remainingMs <= 0) {
    return reconcileTimerAt(state, nowMs);
  }
  const elapsedMs = getElapsedMs(state, nowMs);
  return {
    ...state,
    status: 'paused',
    segmentStartedAtMs: null,
    endsAtMs: null,
    remainingMs,
    elapsedBeforePauseMs: elapsedMs,
  };
}

export function resumeTimer(state: ITimerState, nowMs: number): ITimerState {
  if (state.status !== 'paused' && state.status !== 'interrupted') return state;
  const remainingMs = Math.max(0, state.remainingMs);
  if (remainingMs <= 0) {
    return {
      ...state,
      status: 'completed',
      segmentStartedAtMs: null,
      endsAtMs: null,
      remainingMs: 0,
      elapsedBeforePauseMs: state.durationMs,
      completedAtMs: nowMs,
    };
  }
  return {
    ...state,
    status: 'running',
    segmentStartedAtMs: nowMs,
    endsAtMs: nowMs + remainingMs,
    sessionStartedAtMs: state.sessionStartedAtMs ?? nowMs,
    sessionId: state.sessionId ?? generateId('ses'),
  };
}

export function markInterrupted(state: ITimerState, nowMs: number): ITimerState {
  if (state.status !== 'running' && state.status !== 'paused') return state;
  const remainingMs = getRemainingMs(state, nowMs);
  const elapsedMs = getElapsedMs(state, nowMs);
  return {
    ...state,
    status: 'interrupted',
    segmentStartedAtMs: null,
    endsAtMs: null,
    remainingMs,
    elapsedBeforePauseMs: elapsedMs,
  };
}

export function resetTimer(state: ITimerState, durationMinutes?: number): ITimerState {
  const durationMs =
    durationMinutes !== undefined
      ? Math.max(1, Math.round(durationMinutes)) * 60_000
      : state.durationMs;
  return {
    ...state,
    status: 'idle',
    durationMs,
    sessionStartedAtMs: null,
    segmentStartedAtMs: null,
    endsAtMs: null,
    remainingMs: durationMs,
    elapsedBeforePauseMs: 0,
    completedAtMs: null,
    sessionId: null,
  };
}

export function reconcileTimerAt(state: ITimerState, nowMs: number): ITimerState {
  if (state.status !== 'running' || state.endsAtMs === null) {
    return state;
  }
  if (nowMs >= state.endsAtMs) {
    return {
      ...state,
      status: 'completed',
      segmentStartedAtMs: null,
      endsAtMs: null,
      remainingMs: 0,
      elapsedBeforePauseMs: state.durationMs,
      completedAtMs: state.endsAtMs,
    };
  }
  return {
    ...state,
    remainingMs: Math.max(0, state.endsAtMs - nowMs),
  };
}

export function updateTimerLabel(
  state: ITimerState,
  label: ISessionLabel,
  linkedTaskId?: string | null,
): ITimerState {
  return {
    ...state,
    label,
    linkedTaskId: linkedTaskId !== undefined ? linkedTaskId : state.linkedTaskId,
  };
}

export function updateIdleDuration(state: ITimerState, durationMinutes: number): ITimerState {
  if (state.status !== 'idle') return state;
  const durationMs = Math.max(1, Math.round(durationMinutes)) * 60_000;
  return {
    ...state,
    durationMs,
    remainingMs: durationMs,
  };
}

export function buildSessionRecord(
  state: ITimerState,
  status: 'completed' | 'interrupted',
  endedAtMs: number,
): IFocusSessionRecord | null {
  if (!state.sessionId || !state.sessionStartedAtMs) return null;
  const actualDurationMs =
    status === 'completed' ? state.durationMs : Math.max(0, getElapsedMs(state, endedAtMs));

  // Do not log sub-1-second accidental resets as interrupted sessions.
  if (status === 'interrupted' && actualDurationMs < 1_000) return null;

  return {
    id: state.sessionId,
    kind: state.kind,
    subject: state.label.subject.trim(),
    task: state.label.task.trim(),
    startedAtMs: state.sessionStartedAtMs,
    endedAtMs: status === 'completed' ? (state.completedAtMs ?? endedAtMs) : endedAtMs,
    durationMs: actualDurationMs,
    plannedDurationMs: state.durationMs,
    status,
    linkedTaskId: state.linkedTaskId,
  };
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function getTimerProgress(state: ITimerState, nowMs: number): number {
  if (state.durationMs <= 0) return 0;
  const remaining = getRemainingMs(state, nowMs);
  return Math.min(1, Math.max(0, 1 - remaining / state.durationMs));
}
