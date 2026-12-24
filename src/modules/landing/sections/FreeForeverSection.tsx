import { Minus } from 'lucide-react';
import { FREE_COMMITMENTS } from '@/modules/landing/data';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal } from '@/shared/ui';

export function FreeForeverSection() {
  return (
    <section
      id="free"
      aria-labelledby="free-heading"
      className="relative overflow-hidden border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,var(--overlay-teal-wash),transparent_68%)]"
      />

      <Container className="relative z-10">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:items-end">
          <SectionReveal className="lg:col-span-7">
            <p className="text-sm font-medium text-[var(--accent-teal)]">
              Permanent pricing commitment
            </p>
            <h2
              id="free-heading"
              className="mt-5 text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-6xl lg:text-7xl"
            >
              100% Free. Always.
            </h2>
            <p className="mt-6 max-w-xl text-base leading-7 text-[var(--ink-secondary)] sm:text-lg sm:leading-8">
              Study tools should never hold focus behind a paywall or interrupt a quiet hour with ads. Every feature planned for {SITE_CONFIG.name} stays open to everyone permanently.
            </p>
          </SectionReveal>

          <SectionReveal delayMs={100} className="lg:col-span-5">
            <ul
              className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
              aria-label="Permanent pricing commitments"
            >
              {FREE_COMMITMENTS.map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between gap-4 py-4 text-base font-medium text-[var(--ink-primary)] sm:text-lg"
                >
                  <span>{item}</span>
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </li>
              ))}
            </ul>
          </SectionReveal>
        </div>
      </Container>
    </section>
  );
}
