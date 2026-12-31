/**
 * First-install onboarding eligibility & persistence for Thermometer native apps
 * (Android phone app and Windows desktop app).
 *
 * - NEVER shows on Web (including mobile browsers).
 * - NEVER replays on ordinary app restarts or upgrades from earlier versions.
 * - Kept strictly separate from Distraction Blocker's first-visit permission intro.
 */
import { isAndroidNative } from '@/shared/platform/android';
import { isDesktopApp } from '@/shared/platform/desktop';

export const ANDROID_ONBOARDING_KEY = 'thermometer_android_onboarding_v1';
export const BLOCKER_PERM_INTRO_KEY = 'thermometer_blocker_perm_intro_seen_v1';

let tutorialPreviewActive = false;

export function setTutorialPreviewActive(active: boolean): void {
  tutorialPreviewActive = active;
}

export function isTutorialPreviewActive(): boolean {
  return tutorialPreviewActive;
}

export interface IOnboardingEligibilityInput {
  isAndroidNative: boolean;
  completedFlag: boolean;
  hasExistingUserData: boolean;
}

export function shouldShowAndroidFirstRunOnboarding(
  input: IOnboardingEligibilityInput,
): boolean {
  if (!input.isAndroidNative) return false;
  if (input.completedFlag) return false;
  if (input.hasExistingUserData) return false;
  return true;
}

export function readAndroidOnboardingCompleted(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(ANDROID_ONBOARDING_KEY) === 'done';
  } catch {
    return true;
  }
}

export function markAndroidOnboardingCompleted(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANDROID_ONBOARDING_KEY, 'done');
  } catch {
    // Ignore storage quota issues cleanly.
  }
}

export function isNativeOnboardingRuntime(): boolean {
  return isAndroidNative() || isDesktopApp();
}

export function detectAndroidFirstRun(hasExistingUserData: boolean): boolean {
  if (!isNativeOnboardingRuntime()) return false;
  const completedFlag = readAndroidOnboardingCompleted();
  if (!completedFlag && hasExistingUserData) {
    // Upgrade protection: existing user upgrading from an earlier version must not see onboarding.
    markAndroidOnboardingCompleted();
    return false;
  }
  return shouldShowAndroidFirstRunOnboarding({
    isAndroidNative: true,
    completedFlag,
    hasExistingUserData,
  });
}

export function hasSeenBlockerPermissionIntro(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(BLOCKER_PERM_INTRO_KEY) === 'seen';
  } catch {
    return true;
  }
}

export function markBlockerPermissionIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BLOCKER_PERM_INTRO_KEY, 'seen');
  } catch {
    // Ignore storage quota issues cleanly.
  }
}
