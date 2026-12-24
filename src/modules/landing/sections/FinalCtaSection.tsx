import { Link } from 'react-router-dom';
import { ArrowUpRight, Download } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal, buttonClasses } from '@/shared/ui';

export function FinalCtaSection() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-void)] py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_70%_at_50%_100%,var(--overlay-teal-wash),transparent_68%)]"
      />

      <Container size="narrow" className="relative z-10 text-center">
        <SectionReveal className="flex flex-col items-center">
          <h2
            id="final-cta-heading"
            className="max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl"
          >
            Give your next study hour a calmer place to live
          </h2>
          <p className="mt-5 max-w-lg text-base leading-7 text-[var(--ink-secondary)]">
            Step through to the {SITE_CONFIG.name} entry route to preview where the workspace will live. Free forever, with every feature open.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={SITE_CONFIG.routes.download}
              className={buttonClasses({ variant: 'primary', size: 'lg' })}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download
            </Link>
            <Link
              to={SITE_CONFIG.routes.studyApp}
              className={buttonClasses({ variant: 'secondary', size: 'lg' })}
            >
              Launch in Web
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </SectionReveal>
      </Container>
    </section>
  );
}
