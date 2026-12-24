import { describe, expect, it } from 'vitest';
import {
  buildSessionRecord,
  createIdleTimer,
  formatCountdown,
  getElapsedMs,
  getRemainingMs,
  getTimerProgress,
  markInterrupted,
  pauseTimer,
  reconcileTimerAt,
  resetTimer,
  resumeTimer,
  startTimer,
} from './timer';

describe('timestamp-based timer engine', () => {
  it('starts, pauses, resumes, and stays accurate regardless of tick intervals', () => {
    const t0 = 1_700_000_000_000;
    const idle = createIdleTimer({
      kind: 'focus',
      durationMinutes: 50,
      label: { subject: 'Physics', task: 'Magnetic effects' },
    });

    const running = startTimer(idle, t0);
    expect(running.status).toBe('running');
    expect(running.endsAtMs).toBe(t0 + 50 * 60_000);
    expect(running.sessionId).toBeTruthy();

    // Simulate tab suspended for 12 minutes 30 seconds
    const t1 = t0 + 12 * 60_000 + 30_000;
    expect(getRemainingMs(running, t1)).toBe(37 * 60_000 + 30_000);
    expect(getElapsedMs(running, t1)).toBe(12 * 60_000 + 30_000);
    expect(getTimerProgress(running, t1)).toBeCloseTo(0.25, 3);

    const paused = pauseTimer(running, t1);
    expect(paused.status).toBe('paused');
    expect(paused.remainingMs).toBe(37 * 60_000 + 30_000);
    expect(paused.endsAtMs).toBeNull();

    // Time passes while paused — remaining duration must NOT change
    const t2 = t1 + 10 * 60_000;
    expect(getRemainingMs(paused, t2)).toBe(37 * 60_000 + 30_000);

    const resumed = resumeTimer(paused, t2);
    expect(resumed.status).toBe('running');
    expect(resumed.endsAtMs).toBe(t2 + 37 * 60_000 + 30_000);

    const completed = reconcileTimerAt(resumed, t2 + 40 * 60_000);
    expect(completed.status).toBe('completed');
    expect(completed.remainingMs).toBe(0);
    expect(completed.completedAtMs).toBe(t2 + 37 * 60_000 + 30_000);

    const record = buildSessionRecord(completed, 'completed', t2 + 40 * 60_000);
    expect(record).not.toBeNull();
    expect(record?.durationMs).toBe(50 * 60_000);
    expect(record?.status).toBe('completed');
    expect(record?.subject).toBe('Physics');
    expect(record?.task).toBe('Magnetic effects');
  });

  it('recovers interrupted sessions and ignores accidental sub-second resets', () => {
    const t0 = 1_700_000_000_000;
    const running = startTimer(createIdleTimer({ kind: 'focus', durationMinutes: 25 }), t0);

    expect(buildSessionRecord(running, 'interrupted', t0 + 500)).toBeNull();

    const interrupted = markInterrupted(running, t0 + 5 * 60_000);
    expect(interrupted.status).toBe('interrupted');
    expect(interrupted.remainingMs).toBe(20 * 60_000);

    const record = buildSessionRecord(interrupted, 'interrupted', t0 + 5 * 60_000);
    expect(record?.durationMs).toBe(5 * 60_000);
    expect(record?.status).toBe('interrupted');

    const reset = resetTimer(interrupted, 30);
    expect(reset.status).toBe('idle');
    expect(reset.durationMs).toBe(30 * 60_000);
    expect(reset.sessionId).toBeNull();
  });

  it('formats countdowns cleanly including hours', () => {
    expect(formatCountdown(50 * 60_000)).toBe('50:00');
    expect(formatCountdown(61_200)).toBe('01:02');
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(90 * 60_000)).toBe('01:30:00');
  });

  it('clears endsAtMs on completion and records full elapsed duration on expired pause/resume', () => {
    const t0 = 1_700_000_000_000;
    const running = startTimer(createIdleTimer({ kind: 'focus', durationMinutes: 10 }), t0);
    const completed = pauseTimer(running, t0 + 10 * 60_000 + 100);
    expect(completed.status).toBe('completed');
    expect(completed.endsAtMs).toBeNull();
    expect(completed.elapsedBeforePauseMs).toBe(10 * 60_000);

    const expiredInterrupted = {
      ...createIdleTimer({ kind: 'focus', durationMinutes: 10 }),
      status: 'interrupted' as const,
      remainingMs: 0,
      elapsedBeforePauseMs: 5 * 60_000,
    };
    const resumedDone = resumeTimer(expiredInterrupted, t0);
    expect(resumedDone.status).toBe('completed');
    expect(resumedDone.elapsedBeforePauseMs).toBe(10 * 60_000);
  });
});
