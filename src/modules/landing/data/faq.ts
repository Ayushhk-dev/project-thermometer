import { SITE_CONFIG } from '@/shared/constants/site';

export interface IFaqItem {
  id: string;
  question: string;
  answer: string;
  /** Optional status note making current vs planned facts unmistakable. */
  note?: string;
}

/**
 * Keep undecided product details clearly marked here so they are easy to update
 * as the study app moves beyond this frontend-only landing phase.
 */
export const FAQ_ITEMS: readonly IFaqItem[] = [
  {
    id: 'free',
    question: `Is ${SITE_CONFIG.name} free?`,
    answer: `Yes. ${SITE_CONFIG.name} is planned to remain 100% free permanently, with no advertisements, no subscriptions, no premium tiers, no locked features, and no paid upgrades.`,
    note: 'Pricing commitment',
  },
  {
    id: 'account',
    question: 'Do I need an account?',
    answer:
      'No account is required. Thermometer is guest-only and local-first — sessions, tasks, settings, and theme preferences stay inside your browser using IndexedDB, with JSON export and import built into Settings.',
    note: 'Local-first',
  },
  {
    id: 'phone',
    question: 'Can I use it on my phone?',
    answer:
      'Yes. You can use the responsive web workspace or install the Android APK directly from the Download page. Both include offline focus timers, schedules, analytics, ambient audio, and themes.',
    note: 'Web & Android',
  },
  {
    id: 'blocker',
    question: 'Can I block distracting applications?',
    answer: `Yes, inside the Thermometer Windows desktop and Android apps. Distraction Blocker with Focus Lock supports preset and custom schedules, waiting delays down to zero minutes, screen-time analytics, and balanced confirmation overrides. Browser versions show an informational fallback because web apps cannot block installed software.`,
    note: 'Windows & Android apps',
  },
  {
    id: 'download',
    question: 'Is a downloadable version available?',
    answer:
      'Yes. Downloadable installers for Windows (x64) and Android (APK) are available on the Download page, with native Linux support planned next.',
    note: 'Windows & Android ready',
  },
] as const;
