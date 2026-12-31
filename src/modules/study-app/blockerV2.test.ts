import { describe, expect, it } from 'vitest';
import {
  WAIT_DELAY_STOPS,
  formatWaitDelayLabel,
  snapWaitDelayToStop,
  evaluateBlockDecision,
  createEmptyBlockerState,
  deriveProtectionStatus,
} from './engine/blockerPolicy';

describe('Blocker v2 — Trigger-only wait overlay & truthful protection status', () => {
  it('defines the exact 11 discrete wait stops from 0 ("Use now") to 100 minutes', () => {
    expect(WAIT_DELAY_STOPS).toEqual([0, 5, 10, 15, 20, 30, 40, 50, 60, 80, 100]);
    expect(formatWaitDelayLabel(0)).toBe('Use now');
    expect(formatWaitDelayLabel(5)).toBe('5 min');
    expect(formatWaitDelayLabel(30)).toBe('30 min');
    expect(formatWaitDelayLabel(100)).toBe('100 min');
    expect(snapWaitDelayToStop(7)).toBe(5);
    expect(snapWaitDelayToStop(72)).toBe(80);
    expect(snapWaitDelayToStop(120)).toBe(100);
  });

  it('triggers lock ONLY when focus session is running and app is selected; never bypasses with 0 min', () => {
    const base = createEmptyBlockerState(1_000);
    const state = {
      ...base,
      focusLockEnabled: true,
      selectedApps: [
        {
          id: 'app_yt',
          platform: 'android' as const,
          name: 'YouTube',
          identifier: 'com.google.android.youtube',
          packageName: 'com.google.android.youtube',
          category: 'video' as const,
          enabled: true,
          selectedAtMs: 1_000,
        },
      ],
    };

    // Case 1: No focus session -> unblocked (no overlay)
    const noFocus = evaluateBlockDecision({
      state,
      appId: 'app_yt',
      nowMs: 2_000,
      focusSessionRunning: false,
    });
    expect(noFocus.outcome).toBe('unblocked');

    // Case 2: Unselected app during running focus -> unblocked (no overlay)
    const unselected = evaluateBlockDecision({
      state,
      appId: 'app_unselected',
      nowMs: 2_000,
      focusSessionRunning: true,
    });
    expect(unselected.outcome).toBe('unblocked');

    // Case 3: Running focus + selected app + 0 min ("Use now") -> STILL locked
    const useNowDuringFocus = evaluateBlockDecision({
      state,
      appId: 'app_yt',
      nowMs: 2_000,
      focusSessionRunning: true,
      activeWait: {
        appId: 'app_yt',
        startedAtMs: 2_000,
        expiresAtMs: 2_000,
        delayMinutes: 0,
      },
    });
    expect(useNowDuringFocus.outcome).toBe('locked');
    expect(useNowDuringFocus.canOpenApp).toBe(false);

    // Case 4: 100-minute wait maps cleanly to remaining duration
    const wait100 = evaluateBlockDecision({
      state,
      appId: 'app_yt',
      nowMs: 2_000,
      focusSessionRunning: false,
      activeWait: {
        appId: 'app_yt',
        startedAtMs: 2_000,
        expiresAtMs: 2_000 + 100 * 60_000,
        delayMinutes: 100,
      },
    });
    expect(wait100.outcome).toBe('waiting');
    expect(wait100.waitRemainingMs).toBe(100 * 60_000);
  });

  it('derives truthful protection status without falsely claiming Protection active', () => {
    expect(
      deriveProtectionStatus({
        platform: 'web',
        usageGranted: false,
        overlayGranted: false,
        monitorRunning: false,
        protectionRequested: true,
        overrideActive: false,
      }),
    ).toBe('enforcement_unavailable');

    expect(
      deriveProtectionStatus({
        platform: 'android',
        usageGranted: false,
        overlayGranted: true,
        monitorRunning: false,
        protectionRequested: true,
        overrideActive: false,
      }),
    ).toBe('permissions_missing');

    expect(
      deriveProtectionStatus({
        platform: 'android',
        usageGranted: true,
        overlayGranted: true,
        monitorRunning: false,
        protectionRequested: true,
        overrideActive: false,
        monitorInterrupted: true,
      }),
    ).toBe('interrupted');

    expect(
      deriveProtectionStatus({
        platform: 'android',
        usageGranted: true,
        overlayGranted: true,
        monitorRunning: false,
        protectionRequested: false,
        overrideActive: false,
      }),
    ).toBe('monitoring_not_started');

    expect(
      deriveProtectionStatus({
        platform: 'android',
        usageGranted: true,
        overlayGranted: true,
        monitorRunning: true,
        protectionRequested: true,
        overrideActive: false,
      }),
    ).toBe('protection_active');

    expect(
      deriveProtectionStatus({
        platform: 'android',
        usageGranted: true,
        overlayGranted: true,
        monitorRunning: true,
        protectionRequested: true,
        overrideActive: true,
      }),
    ).toBe('paused_overridden');
  });
});
