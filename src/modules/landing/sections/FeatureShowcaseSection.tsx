import {
  FEATURES,
  FEATURE_STATUS_LABELS,
  type FeatureId,
  type IFeatureItem,
} from '@/modules/landing/data';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal } from '@/shared/ui';
import { FocusTimerVisual } from '../components/feature-visuals/FocusTimerVisual';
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
}: {
  item: IFeatureItem;
  compact?: boolean;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs tracking-[0.08em] text-[var(--accent-teal)]">
          {item.index}
        </span>
        <span className="rounded-full border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-teal)]">
          {FEATURE_STATUS_LABELS[item.status]}
        </span>
      </div>

      <h3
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
  const scheduling = getFeature('smart-scheduling');
  const themes = getFeature('atmospheric-themes');
  const sounds = getFeature('focus-sounds');
  const analytics = getFeature('analytics');
  const history = getFeature('session-history');
  const customization = getFeature('customization');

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
            Every preview below mirrors the live {SITE_CONFIG.name} study dashboard at /app using representative sample data. Everything runs locally in your browser with no account required.
          </p>
        </SectionReveal>

        <div className="mt-16 space-y-20 sm:mt-24 sm:space-y-28">
          {/* 01 — Focus Timer (wide asymmetric split) */}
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

          {/* 02 — Smart Scheduling (reversed editorial split) */}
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

          {/* 03 + 04 — Atmospheric Themes & Focus Sounds (asymmetric 7/5 duo) */}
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

          {/* 05 — Analytics (full-width horizontal band) */}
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

          {/* 06 + 07 — Session History & Customization (editorial pair) */}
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
        </div>
      </Container>
    </section>
  );
}
