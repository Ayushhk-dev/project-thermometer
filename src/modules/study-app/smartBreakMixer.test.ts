import { describe, expect, it } from 'vitest';
import {
  BREAK_ACTIVITIES,
  advanceActiveFocus,
  computeBreakAnalyticsSummary,
  createDefaultSmartBreakState,
  recordCompletedBreak,
  skipSmartBreak,
  snoozeSmartBreak,
} from './engine/smartBreak';
import { BUILT_IN_MIXER_PRESETS, MIXER_SOUNDS } from './audio/mixerEngine';

describe('Smart Break System engine', () => {
  it('tracks active focus time only while running and ignores paused/stopped state', () => {
    const initial = createDefaultSmartBreakState();
    const paused = advanceActiveFocus(initial, 30 * 60_000, false, 1_000);
    expect(paused.accumulatedActiveFocusMs).toBe(0);
    expect(paused.reminderDue).toBe(false);

    const running = advanceActiveFocus(initial, 25 * 60_000, true, 1_000);
    expect(running.reminderDue).toBe(true);
    expect(running.recommendedKind).toBe('micro');
  });

  it('handles snooze postponement and skip resets accurately', () => {
    let state = createDefaultSmartBreakState();
    state = advanceActiveFocus(state, 25 * 60_000, true, 10_000);
    expect(state.reminderDue).toBe(true);

    // Snooze for 5 minutes
    state = snoozeSmartBreak(state, 10_000);
    expect(state.reminderDue).toBe(false);
    expect(state.stats.snoozedReminders).toBe(1);

    // During snooze window, reminder stays suppressed
    state = advanceActiveFocus(state, 60_000, true, 10_000 + 2 * 60_000);
    expect(state.reminderDue).toBe(false);

    // After snooze expires, reminder fires again
    state = advanceActiveFocus(state, 60_000, true, 10_000 + 6 * 60_000);
    expect(state.reminderDue).toBe(true);

    // Skip resets accumulated focus
    state = skipSmartBreak(state);
    expect(state.reminderDue).toBe(false);
    expect(state.accumulatedActiveFocusMs).toBe(0);
    expect(state.stats.skippedBreaks).toBe(1);
  });

  it('recommends a long break after configured microbreak frequency and computes analytics', () => {
    let state = createDefaultSmartBreakState();
    state.settings.longBreakFrequency = 2;

    state = advanceActiveFocus(state, 25 * 60_000, true, 1_000);
    state = recordCompletedBreak(state, 'micro', 2 * 60_000);
    state = advanceActiveFocus(state, 25 * 60_000, true, 2_000);
    state = recordCompletedBreak(state, 'micro', 2 * 60_000);

    // After 2 microbreaks, next due reminder should be a long break
    state = advanceActiveFocus(state, 25 * 60_000, true, 3_000);
    expect(state.recommendedKind).toBe('long');

    state = recordCompletedBreak(state, 'long', 15 * 60_000);
    expect(state.microbreaksSinceLong).toBe(0);
    expect(state.activityIndex).toBe(3 % BREAK_ACTIVITIES.length);

    const summary = computeBreakAnalyticsSummary(state.stats);
    expect(summary.totalCompleted).toBe(3);
    expect(summary.completedMicrobreaks).toBe(2);
    expect(summary.completedLongBreaks).toBe(1);
    expect(summary.totalBreakMinutes).toBe(19);
    expect(summary.avgMinutesBetweenBreaks).toBe(25);
  });
});

describe('Focus Sound Mixer library & presets', () => {
  it('defines 18 unique sound sources and 6 valid built-in presets', () => {
    expect(MIXER_SOUNDS).toHaveLength(18);
    const ids = new Set(MIXER_SOUNDS.map((s) => s.id));
    expect(ids.size).toBe(18);
    expect(MIXER_SOUNDS.filter((s) => s.category === 'Nature')).toHaveLength(9);
    expect(MIXER_SOUNDS.filter((s) => s.category === 'Environment')).toHaveLength(6);
    expect(MIXER_SOUNDS.filter((s) => s.category === 'Noise')).toHaveLength(3);

    expect(BUILT_IN_MIXER_PRESETS).toHaveLength(6);
    for (const preset of BUILT_IN_MIXER_PRESETS) {
      expect(preset.layers.length).toBeGreaterThanOrEqual(2);
      for (const layer of preset.layers) {
        expect(ids.has(layer.soundId)).toBe(true);
        expect(layer.volume).toBeGreaterThan(0);
        expect(layer.volume).toBeLessThanOrEqual(1);
      }
    }
  });
});
