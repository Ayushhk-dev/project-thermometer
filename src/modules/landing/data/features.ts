import { SITE_CONFIG } from '@/shared/constants/site';

export type FeatureStatus = 'planned' | 'in-design' | 'available';

export type FeatureId =
  | 'focus-timer'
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
    id: 'smart-scheduling',
    index: '02',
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
    id: 'atmospheric-themes',
    index: '03',
    title: 'Atmospheric themes',
    summary:
      'Shift the entire mood of your workspace — not just an accent color. Four handcrafted environments pair custom lighting, surfaces, and dial geometry.',
    highlights: [
      'Abyss, Forest, Aurora, and Ember visual environments',
      'Matched dial styles: ring, compass ticks, halo, and notched frame',
      'Live preview stage inside Settings before you apply any theme',
    ],
    status: 'available',
  },
  {
    id: 'focus-sounds',
    index: '04',
    title: 'Focus sounds',
    summary:
      'Open the compact ambient audio popover without leaving your timer. Thirteen local Web Audio soundscapes play completely offline with zero streaming URLs.',
    highlights: [
      'Nature, Spaces, Noise, and Music categories with quick filtering',
      'Heavy Rain, Thunderstorm, Fireplace, Coffee Shop, Library, Pink & Brown Noise',
      'Per-session volume slider, mute toggle, and instant stop control',
    ],
    status: 'available',
  },
  {
    id: 'analytics',
    index: '05',
    title: 'Analytics',
    summary:
      'Review where your focus time actually goes across days, weeks, and months. Computed strictly from locally recorded sessions with breaks excluded.',
    highlights: [
      'Total focus time, completed sessions, today’s progress, and current streak',
      'Interactive Daily, Weekly, and Monthly trend bars with focus tooltips',
      'Subject-wise share breakdown stored solely in your browser',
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
      'Open the non-blocking floating Settings panel while the timer keeps running behind it. Tune durations, themes, sound cues, and local backups in one place.',
    highlights: [
      'Seven organized categories from Pomodoro intervals to Focus Behaviour',
      'Export, validate, import, or clear local IndexedDB data anytime',
      'Background mode, typography, density, and motion preferences',
    ],
    status: 'available',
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
