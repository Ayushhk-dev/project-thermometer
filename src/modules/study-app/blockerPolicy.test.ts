import { describe, expect, it } from 'vitest';
import {
  canSelectWindowsApp,
  computeFocusEquivalence,
  createEmptyBlockerState,
  deduplicateApps,
  evaluateBlockDecision,
  isProfileScheduleActive,
  summarizeBlockerAnalytics,
  type IBlockerAppTarget,
  type IBlockerProfile,
} from './engine/blockerPolicy';

const SAMPLE_APP: IBlockerAppTarget = {
  id: 'app_discord',
  platform: 'windows',
  name: 'Discord',
  identifier: 'discord',
  processName: 'discord',
  category: 'social',
  enabled: true,
  selectedAtMs: 1_000,
};

function makeLocalTime(year: number, monthIndex: number, day: number, hour: number, minute: number): number {
  return new Date(year, monthIndex, day, hour, minute, 0, 0).getTime();
}

describe('Distraction Blocker shared policy engine', () => {
  it('allows unselected and disabled apps unconditionally', () => {
    const state = createEmptyBlockerState(1_000);
    const now = makeLocalTime(2026, 11, 29, 10, 0);

    const unselected = evaluateBlockDecision({
      state,
      appId: 'unknown',
      nowMs: now,
      focusSessionRunning: true,
    });
    expect(unselected.outcome).toBe('unblocked');
    expect(unselected.reason).toBe('not_selected');

    state.selectedApps.push({ ...SAMPLE_APP, enabled: false });
    const disabled = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: now,
      focusSessionRunning: true,
    });
    expect(disabled.outcome).toBe('unblocked');
    expect(disabled.reason).toBe('disabled');
  });

  it('handles no active schedule vs active schedule vs active focus lock vs both', () => {
    const state = createEmptyBlockerState(1_000);
    state.selectedApps.push(SAMPLE_APP);
    const study = state.profiles.find((p) => p.id === 'preset_study')!;
    const tuesdayMorning = makeLocalTime(2026, 11, 29, 10, 0); // Tuesday 10:00

    // No schedule, no focus
    expect(
      evaluateBlockDecision({ state, appId: SAMPLE_APP.id, nowMs: tuesdayMorning, focusSessionRunning: false }).reason,
    ).toBe('no_active_condition');

    // Focus only
    expect(
      evaluateBlockDecision({ state, appId: SAMPLE_APP.id, nowMs: tuesdayMorning, focusSessionRunning: true }).reason,
    ).toBe('focus_active');

    // Schedule only
    study.enabled = true;
    expect(
      evaluateBlockDecision({ state, appId: SAMPLE_APP.id, nowMs: tuesdayMorning, focusSessionRunning: false }).reason,
    ).toBe('schedule_active');

    // Both active
    expect(
      evaluateBlockDecision({ state, appId: SAMPLE_APP.id, nowMs: tuesdayMorning, focusSessionRunning: true }).reason,
    ).toBe('both_active');
  });

  it('handles overnight/midnight-crossing schedules accurately', () => {
    const sleep: IBlockerProfile = {
      id: 'preset_sleep',
      name: 'Sleep',
      isPreset: true,
      presetKind: 'sleep',
      enabled: true,
      appIds: [],
      activeDays: [1], // Monday night into Tuesday morning
      startTime: '22:30',
      endTime: '06:30',
      delayMinutes: 5,
      focusLockEnabled: false,
      createdAtMs: 0,
      updatedAtMs: 0,
    };

    // Monday 23:00 -> active
    expect(isProfileScheduleActive(sleep, makeLocalTime(2026, 11, 28, 23, 0))).toBe(true);
    // Tuesday 05:00 -> active (belongs to Monday's overnight window)
    expect(isProfileScheduleActive(sleep, makeLocalTime(2026, 11, 29, 5, 0))).toBe(true);
    // Tuesday 07:00 -> inactive
    expect(isProfileScheduleActive(sleep, makeLocalTime(2026, 11, 29, 7, 0))).toBe(false);
    // Monday 22:00 -> inactive
    expect(isProfileScheduleActive(sleep, makeLocalTime(2026, 11, 28, 22, 0))).toBe(false);
  });

  it('never lets a zero-minute delay or expired wait bypass active focus lock or schedule', () => {
    const state = createEmptyBlockerState(1_000);
    state.selectedApps.push(SAMPLE_APP);
    const tuesdayMorning = makeLocalTime(2026, 11, 29, 10, 0);

    // 0-minute delay during focus session
    const zeroDelay = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: tuesdayMorning,
      focusSessionRunning: true,
      activeWait: {
        appId: SAMPLE_APP.id,
        startedAtMs: tuesdayMorning,
        expiresAtMs: tuesdayMorning,
        delayMinutes: 0,
      },
    });
    expect(zeroDelay.outcome).toBe('locked');
    expect(zeroDelay.canOpenApp).toBe(false);

    // Nonzero wait active -> waiting
    const waiting = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: tuesdayMorning,
      focusSessionRunning: true,
      activeWait: {
        appId: SAMPLE_APP.id,
        startedAtMs: tuesdayMorning,
        expiresAtMs: tuesdayMorning + 60_000,
        delayMinutes: 1,
      },
    });
    expect(waiting.outcome).toBe('waiting');
    expect(waiting.waitRemainingMs).toBe(60_000);

    // Wait expired while schedule STILL active -> locked
    const study = state.profiles.find((p) => p.id === 'preset_study')!;
    study.enabled = true;
    const afterWaitScheduleActive = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: tuesdayMorning + 120_000,
      focusSessionRunning: false,
      activeWait: {
        appId: SAMPLE_APP.id,
        startedAtMs: tuesdayMorning,
        expiresAtMs: tuesdayMorning + 60_000,
        delayMinutes: 1,
      },
    });
    expect(afterWaitScheduleActive.outcome).toBe('locked');
    expect(afterWaitScheduleActive.reason).toBe('schedule_active');

    // Wait expired AND both focus & schedule ended -> eligible_to_open
    study.enabled = false;
    const eligible = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: tuesdayMorning + 120_000,
      focusSessionRunning: false,
      activeWait: {
        appId: SAMPLE_APP.id,
        startedAtMs: tuesdayMorning,
        expiresAtMs: tuesdayMorning + 60_000,
        delayMinutes: 1,
      },
    });
    expect(eligible.outcome).toBe('eligible_to_open');
    expect(eligible.canOpenApp).toBe(true);
  });

  it('respects manual override window and reverts automatically afterwards', () => {
    const state = createEmptyBlockerState(1_000);
    state.selectedApps.push(SAMPLE_APP);
    const now = makeLocalTime(2026, 11, 29, 10, 0);
    state.manualOverrideUntilMs = now + 15 * 60_000;

    const overridden = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: now,
      focusSessionRunning: true,
    });
    expect(overridden.outcome).toBe('unblocked');
    expect(overridden.overrideActive).toBe(true);

    const afterOverride = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: now + 20 * 60_000,
      focusSessionRunning: true,
    });
    expect(afterOverride.outcome).toBe('locked');
    expect(afterOverride.reason).toBe('focus_active');
  });

  it('protects Thermometer and essential Windows processes from selection', () => {
    expect(canSelectWindowsApp('thermometer.exe')).toBe(false);
    expect(canSelectWindowsApp('explorer.exe')).toBe(false);
    expect(canSelectWindowsApp('svchost.exe')).toBe(false);
    expect(canSelectWindowsApp('C:\\Users\\Me\\AppData\\Local\\Discord\\Discord.exe')).toBe(true);
  });

  it('deduplicates apps and resolves overlapping profiles deterministically', () => {
    const deduped = deduplicateApps([
      { platform: 'windows' as const, identifier: 'Discord', name: 'Discord 1' },
      { platform: 'windows' as const, identifier: 'discord', name: 'Discord 2' },
      { platform: 'android' as const, identifier: 'com.discord', name: 'Discord Mobile' },
    ]);
    expect(deduped).toHaveLength(2);

    const state = createEmptyBlockerState(1_000);
    state.selectedApps.push(SAMPLE_APP);
    const study = state.profiles.find((p) => p.id === 'preset_study')!;
    study.enabled = true;
    state.profiles.push({
      id: 'custom_deep',
      name: 'Deep Coding',
      isPreset: false,
      presetKind: 'custom',
      enabled: true,
      appIds: [SAMPLE_APP.id],
      activeDays: [2],
      startTime: '09:00',
      endTime: '12:00',
      delayMinutes: 4,
      focusLockEnabled: true,
      createdAtMs: 0,
      updatedAtMs: 0,
    });
    const res = evaluateBlockDecision({
      state,
      appId: SAMPLE_APP.id,
      nowMs: makeLocalTime(2026, 11, 29, 10, 0),
      focusSessionRunning: false,
    });
    expect(res.primaryProfile?.id).toBe('custom_deep');
  });

  it('computes accurate focus equivalence and analytics summaries without fake data', () => {
    const eq = computeFocusEquivalence(150 * 60_000, 25);
    expect(eq.equivalentBlocks).toBe(6);
    expect(eq.label).toContain('2h 30m');

    const state = createEmptyBlockerState(1_000);
    const tuesday = makeLocalTime(2026, 11, 29, 10, 0);
    state.usage.push({
      appId: 'app_discord',
      appName: 'Discord',
      category: 'social',
      dateKey: '2026-12-29',
      foregroundMs: 60 * 60_000,
      complete: true,
    });
    state.events.push(
      {
        id: 'e1',
        appId: 'app_discord',
        appName: 'Discord',
        type: 'attempt',
        timestampMs: tuesday,
        profileId: 'preset_study',
        focusSessionId: null,
        delayMinutes: 2,
        overridden: false,
      },
      {
        id: 'e2',
        appId: 'app_discord',
        appName: 'Discord',
        type: 'override',
        timestampMs: tuesday,
        profileId: 'preset_study',
        focusSessionId: null,
        delayMinutes: 0,
        overridden: true,
      },
    );
    const summary = summarizeBlockerAnalytics({
      state,
      dateKeys: ['2026-12-29'],
      focusDurationMinutes: 25,
      completedFocusSessions: 3,
    });
    expect(summary.totalUsageMs).toBe(60 * 60_000);
    expect(summary.attempts).toBe(1);
    expect(summary.overrides).toBe(1);
    expect(summary.completedFocusSessions).toBe(3);
    expect(summary.equivalence.equivalentBlocks).toBe(2);
    expect(summary.incompleteMeasurements).toBe(false);
  });
});
