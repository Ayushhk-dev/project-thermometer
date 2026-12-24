import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, ThermometerLogo, buttonClasses } from '@/shared/ui';

export function StudyAppEntryPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center overflow-hidden bg-[var(--bg-void)] px-5 pt-28 pb-20 outline-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_50%_18%,rgba(28,82,86,0.22),transparent_70%)]"
      />
      <Container size="narrow" className="relative z-10 flex flex-col items-center text-center">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-3.5 py-1.5 font-mono text-xs text-[var(--accent-teal)]">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Temporary route · /app
        </div>

        <ThermometerLogo size="md" className="mb-6" />

        <h1 className="max-w-xl text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
          The study workspace is coming next
        </h1>

        <p className="mt-5 max-w-lg text-base leading-7 text-[var(--ink-secondary)]">
          This route reserves the entry point for the future {SITE_CONFIG.name} study application. The current phase delivers the official landing page only, with no dashboard, authentication, or backend yet.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={SITE_CONFIG.routes.home}
            className={buttonClasses({ variant: 'primary', size: 'md' })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to landing page
          </Link>
          <Link
            to={`${SITE_CONFIG.routes.home}#features`}
            className={buttonClasses({ variant: 'secondary', size: 'md' })}
          >
            View planned features
          </Link>
        </div>
      </Container>
    </main>
  );
}
