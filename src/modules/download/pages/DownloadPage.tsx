import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Download, Laptop, Minus, Monitor, Smartphone } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal, buttonClasses } from '@/shared/ui';

interface IComparisonRow {
  feature: string;
  web: string;
  webHas: boolean;
  windows: string;
  windowsHas: boolean;
}

const COMPARISON_ROWS: readonly IComparisonRow[] = [
  { feature: 'Focus timer', web: 'Yes', webHas: true, windows: 'Yes', windowsHas: true },
  { feature: 'Break timer', web: 'Yes', webHas: true, windows: 'Yes', windowsHas: true },
  { feature: 'Themes (Abyss, Aurora, Forest, Ember)', web: 'Yes', webHas: true, windows: 'Yes', windowsHas: true },
  { feature: 'Music and ambient audio', web: 'Yes', webHas: true, windows: 'Yes', windowsHas: true },
  { feature: 'Analytics & session history', web: 'Yes', webHas: true, windows: 'Yes', windowsHas: true },
  { feature: 'Schedule management', web: 'Yes', webHas: true, windows: 'Yes', windowsHas: true },
  { feature: 'Local data persistence (JSON export/import)', web: 'Yes (browser storage)', webHas: true, windows: 'Yes (app storage)', windowsHas: true },
  {
    feature: 'Native scheduled reminders while closed',
    web: 'No guaranteed delivery when tab closes',
    webHas: false,
    windows: 'Yes (Windows scheduled toast; PC must be awake)',
    windowsHas: true,
  },
  {
    feature: 'System-tray operation',
    web: 'No',
    webHas: false,
    windows: 'Yes',
    windowsHas: true,
  },
];

export function DownloadPage() {
  const { version, supportedOs, installerFileName, windowsInstallerUrl, installerSizeLabel, codeSigned } =
    SITE_CONFIG.desktopApp;
  const hasRealInstaller = Boolean(windowsInstallerUrl);

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      {/* Header */}
      <section className="relative overflow-x-clip border-b border-[var(--border-subtle)] bg-[var(--bg-void)] pt-28 pb-16 sm:pt-36 sm:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,var(--overlay-teal-wash),transparent_70%)]"
        />
        <Container className="relative z-10">
          <SectionReveal className="max-w-2xl">
            <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-6xl">
              Download {SITE_CONFIG.name}
            </h1>
            <p className="mt-4 text-base leading-7 text-[var(--ink-secondary)] sm:text-lg">
              Choose the version that fits your workflow. Same calm interface, same local-first
              philosophy—100% free with zero accounts or advertisements.
            </p>
          </SectionReveal>

          {/* Platform cards */}
          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Primary Windows Card */}
            <SectionReveal className="lg:col-span-6">
              <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-teal)] bg-[var(--bg-surface)] p-6 sm:p-8">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={SITE_CONFIG.assets.appIcon}
                        alt=""
                        width={48}
                        height={48}
                        className="h-12 w-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <Monitor className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
                          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                            {SITE_CONFIG.name} for Windows
                          </h2>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                          v{version} · {supportedOs}
                          {installerSizeLabel ? ` · ${installerSizeLabel}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-5 text-sm leading-6 text-[var(--ink-secondary)]">
                    Packages the full Focus dashboard locally inside Tauri 2 with system-tray
                    operation and native Windows scheduled reminders that can fire even when the
                    window is closed.
                  </p>

                  <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
                    <div>
                      <dt className="text-[var(--ink-muted)]">Installer</dt>
                      <dd className="mt-0.5 font-mono text-[var(--ink-primary)]">{installerFileName}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-muted)]">Code signing</dt>
                      <dd className="mt-0.5 text-[var(--ink-secondary)]">
                        {codeSigned ? 'Signed installer' : 'Unsigned build'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-muted)]">Install mode</dt>
                      <dd className="mt-0.5 text-[var(--ink-secondary)]">Per-user (no admin required)</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-muted)]">File size</dt>
                      <dd className="mt-0.5 font-mono text-[var(--ink-secondary)]">
                        {installerSizeLabel ?? 'Pending build'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-7 space-y-3">
                  {hasRealInstaller ? (
                    <a
                      href={windowsInstallerUrl!}
                      download={installerFileName}
                      className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download for Windows
                    </a>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled
                        aria-describedby="windows-build-note"
                        className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full' })}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        Download for Windows (Build Pending)
                      </button>
                      <p id="windows-build-note" className="text-xs leading-5 text-[var(--ink-muted)]">
                        The Tauri 2 Windows shell and installer workflow are ready in the repository,
                        but no compiled <code className="font-mono text-[var(--ink-secondary)]">{installerFileName}</code> artifact has been published yet. Use Launch in Web today.
                      </p>
                    </>
                  )}
                </div>
              </article>
            </SectionReveal>

            {/* Secondary Coming Soon cards */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
              <SectionReveal delayMs={80}>
                <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--ink-secondary)]">
                        <Laptop className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                          Linux
                        </h2>
                        <p className="text-xs text-[var(--ink-muted)]">Desktop package</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                      Coming Soon
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-[var(--ink-secondary)]">
                    Native Linux desktop builds with local notification scheduling are planned after
                    the Windows release stabilizes. Not available to download yet.
                  </p>
                </article>
              </SectionReveal>

              <SectionReveal delayMs={140}>
                <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-teal)] bg-[var(--bg-surface)] p-6">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--accent-teal)]">
                          <Smartphone className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                            Android APK
                          </h2>
                          <p className="font-mono text-xs text-[var(--ink-muted)]">
                            v{SITE_CONFIG.androidApp.version} · {SITE_CONFIG.androidApp.supportedOs}
                            {SITE_CONFIG.androidApp.apkSizeLabel ? ` · ${SITE_CONFIG.androidApp.apkSizeLabel}` : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-6 text-[var(--ink-secondary)]">
                      Install the full Focus dashboard natively on Android with scheduled local
                      reminders, offline storage, and all four themes.
                    </p>
                  </div>
                  <div className="mt-5">
                    <a
                      href={SITE_CONFIG.androidApp.apkUrl!}
                      download={SITE_CONFIG.androidApp.apkFileName}
                      className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download Android APK
                    </a>
                  </div>
                </article>
              </SectionReveal>
            </div>
          </div>
        </Container>
      </section>

      {/* Website vs Windows App comparison */}
      <section aria-labelledby="comparison-heading" className="bg-[var(--bg-void)] py-16 sm:py-24">
        <Container>
          <SectionReveal className="max-w-2xl">
            <h2
              id="comparison-heading"
              className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl"
            >
              Website vs Windows app
            </h2>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-secondary)] sm:text-base">
              Both versions share the same core study workspace. Browser and desktop storage are
              separate and do not sync automatically—use JSON export/import in Settings to move your
              data anytime.
            </p>
          </SectionReveal>

          {/* Desktop & tablet table */}
          <div className="mt-10 hidden overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-well)] text-xs font-medium text-[var(--ink-muted)]">
                <tr>
                  <th scope="col" className="px-6 py-4">Feature</th>
                  <th scope="col" className="px-6 py-4">Website</th>
                  <th scope="col" className="px-6 py-4 text-[var(--accent-teal)]">Windows App</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <th scope="row" className="px-6 py-4 font-medium text-[var(--ink-primary)]">
                      {row.feature}
                    </th>
                    <td className="px-6 py-4 text-[var(--ink-secondary)]">
                      <span className="inline-flex items-start gap-2">
                        {row.webHas ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                        ) : (
                          <Minus className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                        )}
                        <span>{row.web}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[var(--ink-primary)]">
                      <span className="inline-flex items-start gap-2">
                        {row.windowsHas ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                        ) : (
                          <Minus className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                        )}
                        <span>{row.windows}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked comparison cards (prevents cramped horizontal scrolling) */}
          <div className="mt-8 space-y-3 sm:hidden">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.feature}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <p className="text-sm font-medium text-[var(--ink-primary)]">{row.feature}</p>
                <dl className="mt-3 grid grid-cols-1 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[var(--ink-muted)]">Website</dt>
                    <dd className="text-right text-[var(--ink-secondary)]">{row.web}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[var(--accent-teal)]">Windows</dt>
                    <dd className="text-right text-[var(--ink-primary)]">{row.windows}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <p className="mt-6 text-xs leading-5 text-[var(--ink-muted)]">
            Note on Windows reminders: native scheduled toast notifications can fire while Thermometer
            is closed, provided the computer is powered on and awake during Windows’ delivery window.
          </p>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-void)] py-16 sm:py-20">
        <Container size="narrow" className="text-center">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasRealInstaller ? (
              <a
                href={windowsInstallerUrl!}
                download={installerFileName}
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download for Windows
              </a>
            ) : (
              <button
                type="button"
                disabled
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download for Windows
              </button>
            )}

            <Link
              to={SITE_CONFIG.routes.studyApp}
              className={buttonClasses({ variant: 'secondary', size: 'lg' })}
            >
              Launch in Web
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Container>
      </section>
    </main>
  );
}
