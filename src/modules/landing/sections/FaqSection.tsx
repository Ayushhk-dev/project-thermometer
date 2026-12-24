import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '@/modules/landing/data';
import { Container, SectionReveal } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>('free');

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-void)] py-24 sm:py-32"
    >
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <SectionReveal className="lg:col-span-4">
            <p className="text-sm font-medium text-[var(--accent-teal)]">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl"
            >
              Clear answers, no overpromising
            </h2>
            <p className="mt-4 text-sm leading-6 text-[var(--ink-secondary)]">
              Planned capabilities and undecided details are marked explicitly so you always know what exists today and what comes later.
            </p>
          </SectionReveal>

          <SectionReveal
            delayMs={100}
            className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] lg:col-span-8"
          >
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              const triggerId = `faq-trigger-${item.id}`;
              const panelId = `faq-panel-${item.id}`;

              return (
                <div key={item.id}>
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="group flex w-full items-center justify-between gap-4 py-6 text-left"
                    >
                      <span className="text-base font-medium tracking-[-0.015em] text-[var(--ink-primary)] transition-colors duration-200 group-hover:text-[var(--accent-teal)] sm:text-lg">
                        {item.question}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          'h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-300 ease-[var(--ease-calm)]',
                          isOpen ? 'rotate-180 text-[var(--accent-teal)]' : 'rotate-0',
                        )}
                      />
                    </button>
                  </h3>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    hidden={!isOpen}
                    className="pb-6 pr-6"
                  >
                    {item.note ? (
                      <span className="mb-3 inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.04em] text-[var(--ink-muted)] uppercase">
                        {item.note}
                      </span>
                    ) : null}
                    <p className="text-sm leading-7 text-[var(--ink-secondary)] sm:text-base">
                      {item.answer}
                    </p>
                  </div>
                </div>
              );
            })}
          </SectionReveal>
        </div>
      </Container>
    </section>
  );
}
