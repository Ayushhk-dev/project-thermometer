import { describe, expect, it } from 'vitest';
import { shouldShowAndroidFirstRunOnboarding } from './onboarding/androidOnboarding';

describe('Android first-install onboarding eligibility', () => {
  it('never shows on web or Windows desktop', () => {
    expect(
      shouldShowAndroidFirstRunOnboarding({
        isAndroidNative: false,
        completedFlag: false,
        hasExistingUserData: false,
      }),
    ).toBe(false);
  });

  it('never shows for returning users or upgrades with existing local data', () => {
    expect(
      shouldShowAndroidFirstRunOnboarding({
        isAndroidNative: true,
        completedFlag: true,
        hasExistingUserData: false,
      }),
    ).toBe(false);

    expect(
      shouldShowAndroidFirstRunOnboarding({
        isAndroidNative: true,
        completedFlag: false,
        hasExistingUserData: true,
      }),
    ).toBe(false);
  });

  it('shows only on a genuinely fresh Android native install', () => {
    expect(
      shouldShowAndroidFirstRunOnboarding({
        isAndroidNative: true,
        completedFlag: false,
        hasExistingUserData: false,
      }),
    ).toBe(true);
  });
});
