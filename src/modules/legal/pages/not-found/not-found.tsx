import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, buttonClasses } from '@/shared/ui';

export function NotFoundPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center bg-[var(--bg-void)] px-5 pt-28 pb-20 text-center outline-none"
    >
      <Container size="narrow" className="flex flex-col items-center">
        <p className="font-mono text-sm tracking-[0.12em] text-[var(--accent-teal)]">404</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
          This page could not be found
        </h1>
        <p className="mt-4 max-w-md text-base leading-7 text-[var(--ink-secondary)]">
          The address you entered does not match a route on {SITE_CONFIG.name}.
        </p>
        <Link
          to={SITE_CONFIG.routes.home}
          className={buttonClasses({ variant: 'primary', size: 'md', className: 'mt-8' })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Return home
        </Link>
      </Container>
    </main>
  );
}
