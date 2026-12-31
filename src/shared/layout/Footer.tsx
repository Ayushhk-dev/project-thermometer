import { Link, useLocation } from 'react-router-dom';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, ThermometerLogo } from '@/shared/ui';

export interface IFooterProps {
  inert?: boolean;
}

export function Footer({ inert = false }: IFooterProps) {
  const location = useLocation();
  const isHome = location.pathname === SITE_CONFIG.routes.home;
  const resolveHash = (hash: string) =>
    isHome ? hash : `${SITE_CONFIG.routes.home}${hash}`;

  return (
    <footer
      inert={inert}
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-void)] py-16"
    >
      <Container>
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link
              to={SITE_CONFIG.routes.home}
              aria-label={`${SITE_CONFIG.name} home`}
              className="inline-flex rounded-lg"
            >
              <ThermometerLogo />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-[var(--ink-secondary)]">
              A calm study planning and focus workspace built to stay free forever. No ads, no subscriptions, and no locked features.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-sm font-medium text-[var(--ink-primary)]">
              Navigate
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SITE_CONFIG.navItems.map((item) => (
                <li key={item.href}>
                  {isHome ? (
                    <a
                      href={item.href}
                      className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      to={resolveHash(item.href)}
                      className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
              <li>
                <Link
                  to={SITE_CONFIG.routes.download}
                  className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                >
                  Download
                </Link>
              </li>
              <li>
                <Link
                  to={SITE_CONFIG.routes.studyApp}
                  className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                >
                  Launch in Web
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-sm font-medium text-[var(--ink-primary)]">
              Features
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2 lg:grid-cols-1">
              {SITE_CONFIG.featureLinks.map((feature) => (
                <li key={feature.id}>
                  {isHome ? (
                    <a
                      href={`#${feature.id}`}
                      className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                    >
                      {feature.title}
                    </a>
                  ) : (
                    <Link
                      to={resolveHash(`#${feature.id}`)}
                      className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                    >
                      {feature.title}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-sm font-medium text-[var(--ink-primary)]">
              Privacy
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to={SITE_CONFIG.routes.privacy}
                  className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                >
                  Privacy notice
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/Ayushhk-dev/project-thermometer"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                >
                  GitHub repository
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Ayushhk-dev/project-thermometer/releases/tag/v1.0.0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)]"
                >
                  Releases
                </a>
              </li>
            </ul>
            <p className="mt-4 text-xs leading-5 text-[var(--ink-muted)]">
              Zero tracking scripts, cookies, or third-party analytics on this website.
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-8 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {SITE_CONFIG.copyrightYear} {SITE_CONFIG.name} · Updated{' '}
            <time dateTime="2026-12-31">December 31, 2026</time>
          </p>
          <p>100% free. No advertisements. No paid tiers.</p>
        </div>
      </Container>
    </footer>
  );
}
