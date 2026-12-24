import type { IThemeDefinition, LegacyThemeId, ThemeId } from '../types/domain';

export const THEMES: readonly IThemeDefinition[] = [
  {
    id: 'abyss',
    name: 'Abyss',
    atmosphere: 'Underwater sanctuary',
    description: 'Deep marine teal light over still ocean currents, translucent dark glass, and a clean precision ring.',
    dialVariant: 'ring',
    defaultFontStyle: 'sans',
    previewVoid: '#04080a',
    previewSurface: 'rgba(8, 16, 19, 0.78)',
    previewAccent: '#63bfc4',
    previewAccentSoft: 'rgba(99, 191, 196, 0.22)',
    previewSecondaryGlow: 'rgba(26, 98, 108, 0.36)',
    previewInk: '#eef5f6',
    previewMuted: '#8aa4a8',
    previewImage: '/images/underwater-hero.jpg',
  },
  {
    id: 'forest',
    name: 'Forest',
    atmosphere: 'Botanical twilight',
    description: 'Layered evergreen canopy silhouettes, dappled sage light, soft organic surfaces, and a clean precision ring.',
    dialVariant: 'ring',
    defaultFontStyle: 'sans',
    previewVoid: '#060b08',
    previewSurface: 'rgba(11, 19, 14, 0.80)',
    previewAccent: '#86c298',
    previewAccentSoft: 'rgba(134, 194, 152, 0.20)',
    previewSecondaryGlow: 'rgba(42, 92, 58, 0.42)',
    previewInk: '#edf4ef',
    previewMuted: '#8ea896',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    atmosphere: 'Nocturnal polar sky',
    description: 'Slow indigo and violet luminous ribbons drifting across dark sky glass with a radiant halo timer.',
    dialVariant: 'halo',
    defaultFontStyle: 'sans',
    previewVoid: '#060813',
    previewSurface: 'rgba(12, 16, 30, 0.76)',
    previewAccent: '#8ab4f8',
    previewAccentSoft: 'rgba(138, 180, 248, 0.20)',
    previewSecondaryGlow: 'rgba(130, 96, 210, 0.36)',
    previewInk: '#eff2fa',
    previewMuted: '#9aa4bf',
  },
  {
    id: 'ember',
    name: 'Ember',
    atmosphere: 'Warm candlelit desk',
    description: 'Charcoal obsidian warmed by subtle amber glow and a clean precision ring.',
    dialVariant: 'ring',
    defaultFontStyle: 'sans',
    previewVoid: '#080605',
    previewSurface: 'rgba(18, 14, 11, 0.82)',
    previewAccent: '#d9a466',
    previewAccentSoft: 'rgba(217, 164, 102, 0.22)',
    previewSecondaryGlow: 'rgba(154, 88, 36, 0.38)',
    previewInk: '#f5efe7',
    previewMuted: '#a89986',
  },
] as const;

const LEGACY_THEME_MAP: Record<LegacyThemeId, ThemeId> = {
  abyssal: 'abyss',
  moss: 'forest',
  slate: 'aurora',
  obsidian: 'ember',
};

export function normalizeThemeId(value: unknown): ThemeId | null {
  if (typeof value !== 'string') return null;
  if (value === 'abyss' || value === 'forest' || value === 'aurora' || value === 'ember') {
    return value;
  }
  if (value in LEGACY_THEME_MAP) {
    return LEGACY_THEME_MAP[value as LegacyThemeId];
  }
  return null;
}

export function isValidThemeId(value: unknown): value is ThemeId {
  return normalizeThemeId(value) !== null;
}

export function getThemeDefinition(id: ThemeId): IThemeDefinition {
  const normalized = normalizeThemeId(id) ?? 'abyss';
  return THEMES.find((theme) => theme.id === normalized) ?? THEMES[0]!;
}
