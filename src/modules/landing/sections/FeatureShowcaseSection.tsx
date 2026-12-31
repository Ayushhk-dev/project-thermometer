import {
  Clock,
  Coffee,
  Layers,
  Palette,
  QrCode,
  Shield,
  Sliders,
  Users,
  Zap,
} from 'lucide-react';
import {
  FEATURES,
  FEATURE_STATUS_LABELS,
  V2_FEATURES,
  type FeatureId,
  type IFeatureItem,
} from '@/modules/landing/data';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal } from '@/shared/ui';
import { FocusTimerVisual } from '../components/feature-visuals/FocusTimerVisual';
import { StudyTogetherVisual } from '../components/feature-visuals/StudyTogetherVisual';
import { DistractionBlockerVisual } from '../components/feature-visuals/DistractionBlockerVisual';
import { SmartScheduleVisual } from '../components/feature-visuals/SmartScheduleVisual';
import { AtmosphericThemesVisual } from '../components/feature-visuals/AtmosphericThemesVisual';
import { FocusSoundsVisual } from '../components/feature-visuals/FocusSoundsVisual';
import { AnalyticsVisual } from '../components/feature-visuals/AnalyticsVisual';
import { SessionHistoryVisual } from '../components/feature-visuals/SessionHistoryVisual';
import { CustomizationVisual } from '../components/feature-visuals/CustomizationVisual';

function getFeature(id: FeatureId): IFeatureItem {
  const found = FEATURES.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Missing feature metadata for id: ${id}`);
  }
  return found;
}

function FeatureCopy({
  item,
  compact = false,
  badgeOverride,
}: {
  item: IFeatureItem;
  compact?: boolean;
  badgeOverride?: string;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs tracking-[0.08em] text-[var(--accent-teal)]">
          {item.index}
        </span>
        <span className="rounded-full border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-teal)]">
          {badgeOverride ?? FEATURE_STATUS_LABELS[item.status]}
        </span>
      </div>

      <h3
        id={`heading-${item.id}`}
        className={
          compact
            ? 'mt-4 text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl'
            : 'mt-4 text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl'
        }
      >
        {item.title}
      </h3>

      <p className="mt-3.5 max-w-lg text-base leading-7 text-[var(--ink-secondary)]">
        {item.summary}
      </p>

      <ul className="mt-5 space-y-2.5 text-sm text-[var(--ink-secondary)]">
        {item.highlights.map((point) => (
          <li key={point} className="flex items-start gap-2.5">
            <span
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-teal)]"
              aria-hidden="true"
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FeatureShowcaseSection() {
  const focusTimer = getFeature('focus-timer');
  const studyTogether = getFeature('study-together');
  const distractionBlocker = getFeature('distraction-blocker');
  const scheduling = getFeature('smart-scheduling');
  const analytics = getFeature('analytics');
  const history = getFeature('session-history');
  const customization = getFeature('customization');
  const themes = getFeature('atmospheric-themes');
  const sounds = getFeature('focus-sounds');

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="bg-[var(--bg-void)] py-20 sm:py-28"
    >
      <Container>
        <SectionReveal className="max-w-2xl">
          <p className="text-sm font-medium text-[var(--accent-teal)]">
            Inside the workspace
          </p>
          <h2
            id="features-heading"
            className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl"
          >
            Built around the shape of a real study session
          </h2>
          <p className="mt-4 text-base leading-7 text-[var(--ink-secondary)]">
            Plan your work, study alongside classmates, and block distracting apps when it matters most — all inside {SITE_CONFIG.name} with zero accounts or ads.
          </p>
        </SectionReveal>

        <div className="mt-16 space-y-20 sm:mt-24 sm:space-y-28">
          {/* 01 — Focus Timer */}
          <article
            id={focusTimer.id}
            className="grid scroll-mt-24 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
          >
            <SectionReveal className="lg:col-span-5">
              <FeatureCopy item={focusTimer} />
            </SectionReveal>
            <SectionReveal variant="scale-in" delayMs={100} className="lg:col-span-7">
              <FocusTimerVisual />
            </SectionReveal>
          </article>

          {/* 02 — Study Together (promoted flagship showcase) */}
          <article
            id={studyTogether.id}
            className="grid scroll-mt-24 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
          >
            <SectionReveal
              variant="scale-in"
              delayMs={100}
              className="order-2 lg:order-1 lg:col-span-7"
            >
              <StudyTogetherVisual />
            </SectionReveal>
            <SectionReveal className="order-1 lg:order-2 lg:col-span-5">
              <FeatureCopy item={studyTogether} />
            </SectionReveal>
          </article>

          {/* 03 — Distraction Blocker & Focus Lock (promoted flagship showcase) */}
          <article
            id={distractionBlocker.id}
            className="grid scroll-mt-24 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
          >
            <SectionReveal className="lg:col-span-5">
              <FeatureCopy item={distractionBlocker} badgeOverride="Windows & Android" />
            </SectionReveal>
            <SectionReveal variant="scale-in" delayMs={100} className="lg:col-span-7">
              <DistractionBlockerVisual />
            </SectionReveal>
          </article>

          {/* 04 — Smart Scheduling */}
          <article
            id={scheduling.id}
            className="grid scroll-mt-24 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
          >
            <SectionReveal
              variant="scale-in"
              delayMs={100}
              className="order-2 lg:order-1 lg:col-span-7"
            >
              <SmartScheduleVisual />
            </SectionReveal>
            <SectionReveal className="order-1 lg:order-2 lg:col-span-5">
              <FeatureCopy item={scheduling} />
            </SectionReveal>
          </article>

          {/* 05 — Analytics */}
          <article id={analytics.id} className="scroll-mt-24 space-y-8">
            <SectionReveal className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-6">
                <FeatureCopy item={analytics} />
              </div>
              <p className="text-sm leading-6 text-[var(--ink-muted)] lg:col-span-5 lg:col-start-8">
                Figures inside this preview are illustrative sample values. Inside /app, every chart derives solely from your real local sessions.
              </p>
            </SectionReveal>
            <SectionReveal variant="scale-in" delayMs={100}>
              <AnalyticsVisual />
            </SectionReveal>
          </article>

          {/* 06 + 07 — Session History & Customization */}
          <div className="grid grid-cols-1 gap-12 border-t border-[var(--border-subtle)] pt-16 lg:grid-cols-12 lg:gap-12">
            <SectionReveal className="lg:col-span-7">
              <article id={history.id} className="flex scroll-mt-24 flex-col gap-7">
                <FeatureCopy item={history} compact />
                <SessionHistoryVisual />
              </article>
            </SectionReveal>

            <SectionReveal delayMs={100} className="lg:col-span-5">
              <article id={customization.id} className="flex scroll-mt-24 flex-col gap-7">
                <FeatureCopy item={customization} compact />
                <CustomizationVisual />
              </article>
            </SectionReveal>
          </div>

          {/* 08 + 09 — Atmospheric Themes & Focus Sounds (supporting companions below core features) */}
          <div className="space-y-8 border-t border-[var(--border-subtle)] pt-16">
            <SectionReveal className="max-w-xl">
              <p className="text-sm font-medium text-[var(--ink-muted)]">
                Atmosphere & audio
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
                Shape the room once you sit down to work
              </h2>
            </SectionReveal>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
              <SectionReveal className="lg:col-span-7">
                <article
                  id={themes.id}
                  className="flex h-full scroll-mt-24 flex-col justify-between gap-8 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-9"
                >
                  <FeatureCopy item={themes} compact />
                  <AtmosphericThemesVisual />
                </article>
              </SectionReveal>

              <SectionReveal delayMs={100} className="lg:col-span-5">
                <article
                  id={sounds.id}
                  className="flex h-full scroll-mt-24 flex-col justify-between gap-8 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-9"
                >
                  <FeatureCopy item={sounds} compact />
                  <FocusSoundsVisual />
                </article>
              </SectionReveal>
            </div>
          </div>

          {/* More in v2.0 grid */}
          <section
            id="v2-features"
            aria-labelledby="v2-features-heading"
            className="scroll-mt-24 border-t border-[var(--border-subtle)] pt-16"
          >
            <SectionReveal className="max-w-2xl">
              <p className="text-sm font-medium text-[var(--accent-teal)]">
                More in v2.0
              </p>
              <h2
                id="v2-features-heading"
                className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-4xl"
              >
                Built to stay local, free, and distraction-free
              </h2>
              <p className="mt-3 text-base leading-7 text-[var(--ink-secondary)]">
                Every addition below runs with zero accounts, zero subscriptions, and zero ads across Thermometer’s web, Windows, and Android experiences.
              </p>
            </SectionReveal>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {V2_FEATURES.map((item, idx) => {
                const iconMap: Record<string, typeof Shield> = {
                  'v2-workspace': Layers,
                  'v2-mixer': Sliders,
                  'v2-sync': QrCode,
                  'v2-smart-break': Coffee,
                  'v2-quick-capture': Zap,
                  'v2-transparent-ui': Palette,
                };
                const Icon = iconMap[item.id] ?? (item.id === 'v2-together' ? Users : Clock);
                return (
                  <SectionReveal key={item.id} delayMs={Math.min(idx * 50, 250)}>
                    <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--accent-teal)]">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {item.platformNote}
                          </span>
                        </div>
                        <h4 id={`heading-${item.id}`} className="mt-4 text-sm font-semibold text-[var(--ink-primary)]">
                          {item.title}
                        </h4>
                        <p className="mt-2 text-xs leading-5 text-[var(--ink-secondary)]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </SectionReveal>
                );
              })}
            </div>
          </section>
        </div>
      </Container>
    </section>
  );
}
