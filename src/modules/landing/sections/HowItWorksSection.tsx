import { ArrowUpRight, CalendarClock, Timer } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '@/modules/landing/data';
import { Container, SectionReveal } from '@/shared/ui';

function StepCue({ step }: { step: string }) {
  if (step === '01') {
    return (
      <div
        aria-hidden="true"
        className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--ink-primary)]"
      >
        <span>Launch Study</span>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ink-primary)] text-[var(--ink-control-dark)]">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    );
  }

  if (step === '02') {
    return (
      <div
        aria-hidden="true"
        className="inline-flex h-11 items-center gap-3 rounded-lg border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-3.5"
      >
        <CalendarClock className="h-4 w-4 text-[var(--accent-teal)]" />
        <span className="font-mono text-xs text-[var(--ink-primary)] tabular-nums">
          Thu · 15:00
        </span>
        <span className="font-mono text-[11px] text-[var(--ink-secondary)]">50m</span>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="inline-flex h-11 items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5"
    >
      <Timer className="h-4 w-4 text-[var(--accent-teal)]" />
      <span className="font-mono text-sm font-medium text-[var(--ink-primary)] tabular-nums">
        50:00
      </span>
      <span className="flex h-4 items-end gap-0.5">
        <span className="h-1.5 w-1 rounded-t bg-[var(--accent-teal-bar)]" />
        <span className="h-3 w-1 rounded-t bg-[var(--accent-teal-bar-soft)]" />
        <span className="h-2.5 w-1 rounded-t bg-[var(--accent-teal-bar)]" />
        <span className="h-4 w-1 rounded-t bg-[var(--accent-teal)]" />
      </span>
    </div>
  );
}

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="bg-[var(--bg-void)] py-24 sm:py-32"
    >
      <Container>
        <SectionReveal className="max-w-xl">
          <h2
            id="how-heading"
            className="text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl"
          >
            Three quiet steps from plan to finished session
          </h2>
        </SectionReveal>

        {/* Open hairline-ruled horizontal progression (breaks repetitive boxed card rhythm) */}
        <ol className="mt-14 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-10">
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <li key={item.step}>
              <SectionReveal
                delayMs={idx * 100}
                className="flex h-full flex-col border-t border-[var(--border-strong)] pt-7"
              >
                <div className="mb-6 flex items-baseline justify-between gap-4">
                  <span className="font-mono text-3xl font-medium tracking-[-0.04em] text-[var(--accent-teal)] tabular-nums">
                    {item.step}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">Step {item.step}</span>
                </div>

                <div className="mb-6">
                  <StepCue step={item.step} />
                </div>

                <h3 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </SectionReveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
