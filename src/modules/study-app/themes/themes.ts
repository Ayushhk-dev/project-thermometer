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
  {
    id: 'crimson',
    name: 'Crimson',
    atmosphere: 'Deep velvet dark',
    description: 'Deep crimson shadows with controlled scarlet highlights, dramatic contrast, and a clean precision ring.',
    dialVariant: 'ring',
    defaultFontStyle: 'sans',
    previewVoid: '#090708',
    previewSurface: 'rgba(40, 16, 21, 0.86)',
    previewAccent: '#e83c4d',
    previewAccentSoft: 'rgba(232, 60, 77, 0.16)',
    previewSecondaryGlow: 'rgba(165, 31, 49, 0.34)',
    previewInk: '#f5ecee',
    previewMuted: '#a99a9d',
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    atmosphere: 'Pure monochrome black',
    description: 'True #000000 black surfaces, crisp grayscale hierarchy, and zero color distractions.',
    dialVariant: 'ring',
    defaultFontStyle: 'sans',
    previewVoid: '#000000',
    previewSurface: 'rgba(17, 17, 17, 0.94)',
    previewAccent: '#dadada',
    previewAccentSoft: 'rgba(218, 218, 218, 0.14)',
    previewSecondaryGlow: 'rgba(146, 146, 146, 0.18)',
    previewInk: '#f2f2f2',
    previewMuted: '#858585',
  },
  {
    id: 'arctic',
    name: 'Arctic',
    atmosphere: 'Frozen midnight blue',
    description: 'Glacial midnight blue depth with icy cyan illumination and a luminous halo dial.',
    dialVariant: 'halo',
    defaultFontStyle: 'sans',
    previewVoid: '#07131d',
    previewSurface: 'rgba(16, 42, 58, 0.84)',
    previewAccent: '#65d9f2',
    previewAccentSoft: 'rgba(101, 217, 242, 0.16)',
    previewSecondaryGlow: 'rgba(50, 141, 181, 0.34)',
    previewInk: '#e8f7fc',
    previewMuted: '#91aebb',
  },
  {
    id: 'sakura',
    name: 'Sakura',
    atmosphere: 'Muted dusk blossom',
    description: 'Deep plum charcoal softened by restrained rose accents and calm dusk light.',
    dialVariant: 'ring',
    defaultFontStyle: 'sans',
    previewVoid: '#160d16',
    previewSurface: 'rgba(48, 32, 51, 0.86)',
    previewAccent: '#f18ab8',
    previewAccentSoft: 'rgba(241, 138, 184, 0.16)',
    previewSecondaryGlow: 'rgba(183, 91, 135, 0.32)',
    previewInk: '#f9edf3',
    previewMuted: '#b5a0ad',
  },
  {
    id: 'solar',
    name: 'Solar',
    atmosphere: 'Dark gold horizon',
    description: 'Warm bronze and dark gold surfaces lit by restrained amber glow and a soft solar halo.',
    dialVariant: 'halo',
    defaultFontStyle: 'sans',
    previewVoid: '#100d08',
    previewSurface: 'rgba(42, 33, 21, 0.86)',
    previewAccent: '#ffb34d',
    previewAccentSoft: 'rgba(255, 179, 77, 0.16)',
    previewSecondaryGlow: 'rgba(184, 121, 50, 0.34)',
    previewInk: '#fff4e4',
    previewMuted: '#b6a58d',
  },
  {
    id: 'amethyst',
    name: 'Amethyst',
    atmosphere: 'Velvet lavender dusk',
    description: 'Deep royal purple glass illuminated by soft luminous lavender highlights and a calm halo dial.',
    dialVariant: 'halo',
    defaultFontStyle: 'sans',
    previewVoid: '#0b0714',
    previewSurface: 'rgba(31, 20, 53, 0.86)',
    previewAccent: '#b99aff',
    previewAccentSoft: 'rgba(185, 154, 255, 0.16)',
    previewSecondaryGlow: 'rgba(124, 77, 255, 0.34)',
    previewInk: '#f4effc',
    previewMuted: '#a494c2',
  },
] as const;

const LEGACY_THEME_MAP: Record<LegacyThemeId, ThemeId> = {
  abyssal: 'abyss',
  moss: 'forest',
  slate: 'aurora',
};

const VALID_THEME_IDS = new Set<string>(THEMES.map((theme) => theme.id));

export function normalizeThemeId(value: unknown): ThemeId | null {
  if (typeof value !== 'string') return null;
  if (VALID_THEME_IDS.has(value)) {
    return value as ThemeId;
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
