import { describe, expect, it } from 'vitest';
import { SITE_CONFIG } from './site';
import { cn } from '@/shared/utils/cn';

describe('site configuration and cn utility', () => {
  it('exposes the temporary Thermometer product name and required routes', () => {
    expect(SITE_CONFIG.name).toBe('Thermometer');
    expect(SITE_CONFIG.routes.home).toBe('/');
    expect(SITE_CONFIG.routes.studyApp).toBe('/app');
    expect(SITE_CONFIG.routes.privacy).toBe('/privacy');
  });

  it('points to the two verified local image assets', () => {
    expect(SITE_CONFIG.assets.heroBackground).toBe('/images/underwater-hero.jpg');
    expect(SITE_CONFIG.assets.hourglass).toBe('/images/hourglass.png');
  });

  it('merges conditional Tailwind classes cleanly', () => {
    expect(cn('px-4 py-2', 'px-6', false && 'hidden', 'text-sm')).toBe('py-2 px-6 text-sm');
  });
});
