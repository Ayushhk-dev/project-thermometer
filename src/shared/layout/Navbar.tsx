import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, ThermometerLogo, buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { navbarStyles } from './Navbar.styles';
import { useState } from 'react';

export interface INavbarProps {
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Navbar({ menuOpen, onMenuOpenChange }: INavbarProps) {
  const location = useLocation();
  const isHome = location.pathname === SITE_CONFIG.routes.home;
  const [scrolled, setScrolled] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    onMenuOpenChange(false);
  }, [location.pathname, location.hash, onMenuOpenChange]);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const desktopQuery = window.matchMedia?.('(min-width: 768px)');
    const onViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        onMenuOpenChange(false);
      }
    };
    desktopQuery?.addEventListener?.('change', onViewportChange);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onMenuOpenChange(false);
        window.requestAnimationFrame(() => triggerRef.current?.focus());
        return;
      }

      if (event.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter(
          (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true',
        );

        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialog.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const rafId = window.requestAnimationFrame(() => {
      firstMobileLinkRef.current?.focus();
    });

    return () => {
      document.body.style.overflow = previousOverflow;
      desktopQuery?.removeEventListener?.('change', onViewportChange);
      window.removeEventListener('keydown', onKeyDown);
      window.cancelAnimationFrame(rafId);
    };
  }, [menuOpen, onMenuOpenChange]);

  const resolveSectionHref = (hash: string) =>
    isHome ? hash : `${SITE_CONFIG.routes.home}${hash}`;

  const handleCloseMenu = () => {
    onMenuOpenChange(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <>
      <header
        inert={menuOpen}
        className={cn(
          navbarStyles.header,
          scrolled ? navbarStyles.headerScrolled : navbarStyles.headerTop,
        )}
      >
        <Container className={navbarStyles.inner}>
          <Link
            to={SITE_CONFIG.routes.home}
            aria-label={`${SITE_CONFIG.name} home`}
            className="rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--accent-teal)]"
          >
            <ThermometerLogo />
          </Link>

          <nav aria-label="Primary" className={navbarStyles.navDesktop}>
            {SITE_CONFIG.navItems.map((item) =>
              isHome ? (
                <a
                  key={item.href}
                  href={item.href}
                  className={navbarStyles.navLink}
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  to={resolveSectionHref(item.href)}
                  className={navbarStyles.navLink}
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to={SITE_CONFIG.routes.download}
              aria-current={location.pathname === SITE_CONFIG.routes.download ? 'page' : undefined}
              className={cn(
                buttonClasses({ variant: 'secondary', size: 'sm' }),
                'hidden sm:inline-flex',
              )}
            >
              Download
            </Link>

            <Link
              to={SITE_CONFIG.routes.studyApp}
              aria-current={location.pathname === SITE_CONFIG.routes.studyApp ? 'page' : undefined}
              className={cn(
                buttonClasses({ variant: 'primary', size: 'sm' }),
                'hidden sm:inline-flex',
              )}
            >
              Launch in Web
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              ref={triggerRef}
              type="button"
              className={navbarStyles.menuToggle}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label="Open navigation menu"
              onClick={() => onMenuOpenChange(true)}
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </Container>
      </header>

      <div
        ref={dialogRef}
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className={cn(
          navbarStyles.mobilePanel,
          menuOpen
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0',
        )}
      >
        <div>
          <div className="mb-10 flex h-11 items-center justify-between">
            <ThermometerLogo />
            <button
              type="button"
              onClick={handleCloseMenu}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] transition-colors duration-200 hover:border-[var(--border-teal)]"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Mobile primary" className="flex flex-col gap-2">
            {SITE_CONFIG.navItems.map((item, idx) => {
              const linkClass = cn(
                'border-b border-[var(--border-subtle)] py-4 text-2xl font-medium tracking-[-0.02em] text-[var(--ink-primary)] transition-[opacity,transform,color] duration-500 ease-[var(--ease-calm)] hover:text-[var(--accent-teal)]',
                menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
              );
              const linkStyle = menuOpen
                ? { transitionDelay: `${Math.min(idx * 60, 240)}ms` }
                : undefined;

              return isHome ? (
                <a
                  key={item.href}
                  ref={idx === 0 ? firstMobileLinkRef : undefined}
                  href={item.href}
                  onClick={() => onMenuOpenChange(false)}
                  style={linkStyle}
                  className={linkClass}
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  ref={idx === 0 ? firstMobileLinkRef : undefined}
                  to={resolveSectionHref(item.href)}
                  onClick={() => onMenuOpenChange(false)}
                  style={linkStyle}
                  className={linkClass}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            to={SITE_CONFIG.routes.download}
            onClick={() => onMenuOpenChange(false)}
            className={buttonClasses({ variant: 'secondary', size: 'lg', className: 'w-full' })}
          >
            Download
          </Link>
          <Link
            to={SITE_CONFIG.routes.studyApp}
            onClick={() => onMenuOpenChange(false)}
            className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
          >
            Launch in Web
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleCloseMenu}
            className="text-center text-sm text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]"
          >
            Close menu
          </button>
        </div>
      </div>
    </>
  );
}
