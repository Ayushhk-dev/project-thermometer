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
      'Yes. Both this website and the web study workspace adapt to mobile screens with a compact bottom dock. Native mobile and desktop installers are future plans rather than current functionality.',
    note: 'Responsive web today',
  },
  {
    id: 'blocker',
    question: 'Can I block distracting websites?',
    answer: `Website and app blocking are not currently active inside the browser workspace because a regular web app cannot enforce system-wide blocks honestly. Use fullscreen Focus Mode today while native companion options remain a future consideration.`,
    note: 'Not active in web app',
  },
  {
    id: 'download',
    question: 'Will a downloadable version be available?',
    answer:
      'Downloadable Windows and mobile versions are future plans, not current functionality. There is no installer to download today.',
    note: 'Future plan',
  },
] as const;
