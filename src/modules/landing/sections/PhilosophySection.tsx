import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal } from '@/shared/ui';
import { HourglassFrame } from '../components/HourglassFrame';
import { TaglineReveal } from '../components/TaglineReveal';

const STATEMENT =
  'Be so deeply immersed in your work that the world disappears, time dissolves, and only creation remains';

export function PhilosophySection() {
  return (
    <section
      id="philosophy"
      aria-label="Design philosophy"
      className="relative overflow-hidden bg-[var(--bg-obsidian)] py-20 sm:py-28 lg:py-32"
    >
      {/* Seamless transition from cool abyssal void (#040708) into warm obsidian (#060504) and back */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--bg-void)] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--bg-void)] to-transparent"
      />

      <Container className="relative z-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <SectionReveal variant="scale-in" className="lg:col-span-5">
            <HourglassFrame />
          </SectionReveal>

          <div className="max-w-[620px] lg:col-span-7">
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-8 bg-[var(--accent-brass)]" aria-hidden="true" />
              <span className="font-mono text-[11px] tracking-[0.12em] text-[var(--accent-brass)] uppercase">
                Time, made visible
              </span>
            </div>

            <TaglineReveal text={STATEMENT} />

            <p className="mt-7 max-w-lg text-base leading-7 text-[var(--ink-secondary)]">
              Most productivity tools compete for your attention with streaks, popups, and urgency. {SITE_CONFIG.name} is designed to slow the room down so you can finish the hour you planned.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
