import { SITE_CONFIG } from '@/shared/constants/site';

export type FeatureStatus = 'planned' | 'in-design' | 'available';

export type FeatureId =
  | 'focus-timer'
  | 'study-together'
  | 'distraction-blocker'
  | 'smart-scheduling'
  | 'atmospheric-themes'
  | 'focus-sounds'
  | 'analytics'
  | 'session-history'
  | 'customization';

export interface IFeatureItem {
  id: FeatureId;
  index: string;
  title: string;
  summary: string;
  highlights: readonly string[];
  /** Update this single field as features ship inside /app. */
  status: FeatureStatus;
}

export const FEATURE_STATUS_LABELS: Record<FeatureStatus, string> = {
  planned: 'Planned',
  'in-design': 'In design',
  available: 'Available',
};

export const FEATURES: readonly IFeatureItem[] = [
  {
    id: 'focus-timer',
    index: '01',
    title: 'Focus timer',
    summary:
      'Set your own focus intervals and breaks without rigid templates. Switch into a quiet full focus view when you need everything else out of the way.',
    highlights: [
      'Timestamp-based timer that survives tab switches and refreshes',
      'Optional subject and task label with subtle Pomodoro cycle dots',
      'Mechanical clock start and stop cues plus fullscreen Focus Mode',
    ],
    status: 'available',
  },
  {
    id: 'study-together',
    index: '02',
    title: 'Study Together',
    summary:
      'Study side-by-side with friends, classmates, or study groups in private invite-only rooms. Everyone follows the same synced countdown with zero accounts or social feeds.',
    highlights: [
      'Private room codes with creator controls and optional mic, camera, or screen share',
      'Synced focus and break timer so late joiners stay aligned automatically',
      'Room chat with reactions and independent local focus history per student',
    ],
    status: 'available',
  },
  {
    id: 'distraction-blocker',
    index: '03',
    title: 'Distraction blocker',
    summary:
      'Keep social apps, games, and streaming out of reach during active focus sessions and study schedules. Available natively in the Windows and Android apps.',
    highlights: [
      'Study, Work, Sleep, and custom profiles with overnight schedule support',
      'Focus Lock tied directly to your running timer with an adjustable waiting delay',
      'Local screen-time reports, real app icons, and honest browser fallback on web',
    ],
    status: 'available',
  },
  {
    id: 'smart-scheduling',
    index: '04',
    title: 'Smart scheduling',
    summary:
      'Plan tasks across a full seven-day week inside your browser. Click any day to review its plan, add tasks, and launch them directly into the focus timer.',
    highlights: [
      'Clickable Monday–Sunday calendar with distinct selected-day focus',
      'Optional in-app reminders enabled by default and toggleable per task',
      'One-click link to load a scheduled task into your active session',
    ],
    status: 'available',
  },
  {
    id: 'analytics',
    index: '05',
    title: 'Analytics',
    summary:
      'Review where your focus time actually goes across days, weeks, and months. Toggle into the chronological Focus Timeline whenever you want session-by-session detail.',
    highlights: [
      'Total focus time, completed sessions, today’s progress, and current streak',
      'Focus Timeline with Day, Week, and Month views and Smart Break stats',
      'Subject-wise share breakdown stored solely on your device',
    ],
    status: 'available',
  },
  {
    id: 'session-history',
    index: '06',
    title: 'Session history',
    summary:
      'Look back through completed and interrupted focus sessions with timestamps, durations, and inline editing right inside Analytics.',
    highlights: [
      'Chronological log with subject, task, start, end, duration, and status',
      'Rename or remove individual sessions inline without leaving the table',
      'Filter cleanly by date range and subject',
    ],
    status: 'available',
  },
  {
    id: 'customization',
    index: '07',
    title: 'Customization',
    summary:
      'Open the non-blocking floating Settings panel while the timer keeps running behind it. Tune Smart Break intervals, device sync, themes, and local backups in one place.',
    highlights: [
      'Smart Break System, Sync Devices, Pomodoro intervals, and Focus Behaviour',
      'Export, validate, import, or clear local IndexedDB data anytime',
      'Quick Capture shortcut (Ctrl + Shift + Alt), typography, density, and motion controls',
    ],
    status: 'available',
  },
  {
    id: 'atmospheric-themes',
    index: '08',
    title: 'Atmospheric themes',
    summary:
      'Shift the entire mood of your workspace — not just an accent color. Ten handcrafted environments pair custom lighting, surfaces, and dial geometry.',
    highlights: [
      'Abyss, Amethyst, Forest, Aurora, Ember, Crimson, Obsidian, Arctic, Sakura, and Solar',
      'Matched dial styles: ring, compass ticks, halo, and notched frame',
      'Instant click-to-apply switching across every view and overlay',
    ],
    status: 'available',
  },
  {
    id: 'focus-sounds',
    index: '09',
    title: 'Focus sounds',
    summary:
      'Open the compact ambient audio popover without leaving your timer. Forty offline Web Audio tracks and an 18-layer Sound Mixer play locally with zero streaming URLs.',
    highlights: [
      'Lo-fi, Classical, Nature, Spaces, Ambient, Frequency, and Atmosphere categories',
      'Multi-layer Focus Sound Mixer with built-in and custom presets',
      'Local audio import (MP3, WAV, OGG, FLAC, M4A), playlists, and favourites',
    ],
    status: 'available',
  },
] as const;

export interface IV2FeatureItem {
  id: string;
  title: string;
  description: string;
  platformNote: string;
}

export const V2_FEATURES: readonly IV2FeatureItem[] = [
  {
    id: 'v2-workspace',
    title: 'Workspaces',
    description:
      'Saved focus environments combining your preferred focus duration, automatic or manual break mode, audio track, and quick-launch timer inside a dedicated view.',
    platformNote: 'Web, Windows & Android',
  },
  {
    id: 'v2-mixer',
    title: 'Focus Sound Mixer',
    description:
      'Layer 18 ambient sounds simultaneously with independent volume, mute, master control, 6 built-in presets, and saved custom mixes alongside your 40 offline tracks.',
    platformNote: 'Works offline',
  },
  {
    id: 'v2-sync',
    title: 'Thermometer Sync',
    description:
      'Pair Windows and Android devices using QR codes with camera scanning and encrypted local Wi-Fi or optional relay sync — no login, email, or cloud account.',
    platformNote: 'Encrypted multi-device',
  },
  {
    id: 'v2-smart-break',
    title: 'Smart Break & Focus Timeline',
    description:
      'Adaptive microbreak and long-break reminders with snooze/skip and guided activities, paired with a chronological Day, Week, and Month Focus Timeline inside Analytics.',
    platformNote: 'Local-first',
  },
  {
    id: 'v2-quick-capture',
    title: 'Quick Capture',
    description:
      'Press Ctrl + Shift + Alt on desktop or open it from the sidebar on Android to save tasks, quick notes, or reminders without breaking your flow.',
    platformNote: 'App & desktop',
  },
  {
    id: 'v2-transparent-ui',
    title: '10 themes & transparent menu',
    description:
      'Expanded from 4 to 10 complete visual environments — adding Crimson, Obsidian, Arctic, Sakura, Solar, and Amethyst — with a floating transparent slide-over sidebar.',
    platformNote: 'Instant apply',
  },
] as const;

export const FREE_COMMITMENTS = [
  'No advertisements',
  'No subscriptions',
  'No premium tiers',
  'No locked features',
  'No paid upgrades',
] as const;

export interface IHowItWorksStep {
  step: string;
  title: string;
  description: string;
}

export const HOW_IT_WORKS_STEPS: readonly IHowItWorksStep[] = [
  {
    step: '01',
    title: `Open ${SITE_CONFIG.name}`,
    description: `Launch straight into the local-first workspace with no account or sign-up wall.`,
  },
  {
    step: '02',
    title: 'Plan your study session',
    description: 'Set an optional subject, pick a duration or scheduled task, and choose an ambient sound.',
  },
  {
    step: '03',
    title: 'Focus, track and improve',
    description: 'Stay in quiet timed sessions and review honest daily, weekly, and monthly summaries.',
  },
] as const;
