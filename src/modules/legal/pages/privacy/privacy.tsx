import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, buttonClasses } from '@/shared/ui';

export function PrivacyPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-[calc(100svh-4rem)] bg-[var(--bg-void)] pt-32 pb-24 outline-none">
      <Container size="narrow">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
          Privacy notice
        </div>

        <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
          Built without tracking
        </h1>

        <div className="mt-8 space-y-6 border-t border-[var(--border-subtle)] pt-8 text-base leading-7 text-[var(--ink-secondary)]">
          <p>
            This official {SITE_CONFIG.name} landing page is a static, frontend only website. It does not require an account, does not collect personal information, and does not transmit form data anywhere.
          </p>
          <p>
            There are no advertisements, tracking scripts, third party analytics services, or marketing cookies on this site. Typography is bundled locally so visiting the page makes no external font requests.
          </p>
          <p>
            The full {SITE_CONFIG.name} study app runs entirely locally on your device. Your focus
            sessions, timer state, scheduled tasks, themes, and preferences are stored in local
            IndexedDB storage — never uploaded to a server. Each platform (Web, Windows, and
            Android) keeps its own separate local storage, and you can export, import, or clear
            your data anytime in Settings.
          </p>
        </div>

        <div className="mt-10">
          <Link
            to={SITE_CONFIG.routes.home}
            className={buttonClasses({ variant: 'secondary', size: 'md' })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to {SITE_CONFIG.name}
          </Link>
        </div>
      </Container>
    </main>
  );
}
