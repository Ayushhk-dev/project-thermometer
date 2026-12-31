import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Download, Laptop, Minus, Monitor, Smartphone } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal, buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

interface IComparisonRow {
  feature: string;
  web: string;
  webHas: boolean;
  windows: string;
  windowsHas: boolean;
  android: string;
  androidHas: boolean;
}

const COMPARISON_ROWS: readonly IComparisonRow[] = [
  {
    feature: 'Focus & break timer',
    web: 'Yes',
    webHas: true,
    windows: 'Yes',
    windowsHas: true,
    android: 'Yes',
    androidHas: true,
  },
  {
    feature: 'Distraction Blocker & Focus Lock',
    web: 'Not available in browsers',
    webHas: false,
    windows: 'Yes (native process guard)',
    windowsHas: true,
    android: 'Yes (Usage Access & overlay)',
    androidHas: true,
  },
  {
    feature: 'Study Together (private rooms)',
    web: 'Needs signaling server',
    webHas: false,
    windows: 'Yes (with room server)',
    windowsHas: true,
    android: 'Yes (with room server)',
    androidHas: true,
  },
  {
    feature: 'Quick Capture (tasks, notes, reminders)',
    web: 'In-tab only (Ctrl + Shift + Alt)',
    webHas: true,
    windows: 'Yes (Ctrl + Shift + Alt)',
    windowsHas: true,
    android: 'Yes (sidebar menu)',
    androidHas: true,
  },
  {
    feature: 'Workspaces',
    web: 'Yes',
    webHas: true,
    windows: 'Yes',
    windowsHas: true,
    android: 'Yes',
    androidHas: true,
  },
  {
    feature: 'Smart Break & Focus Timeline',
    web: 'Yes',
    webHas: true,
    windows: 'Yes',
    windowsHas: true,
    android: 'Yes',
    androidHas: true,
  },
  {
    feature: '10 themes & transparent menu',
    web: 'Yes',
    webHas: true,
    windows: 'Yes',
    windowsHas: true,
    android: 'Yes',
    androidHas: true,
  },
  {
    feature: '40 offline tracks & 18-layer Sound Mixer',
    web: 'Yes',
    webHas: true,
    windows: 'Yes',
    windowsHas: true,
    android: 'Yes',
    androidHas: true,
  },
  {
    feature: 'Thermometer Sync (QR pairing)',
    web: 'Local Wi-Fi / relay URL',
    webHas: true,
    windows: 'Yes (QR + camera / code)',
    windowsHas: true,
    android: 'Yes (QR camera scanner)',
    androidHas: true,
  },
  {
    feature: 'Native scheduled reminders while closed',
    web: 'No guaranteed delivery when closed',
    webHas: false,
    windows: 'Yes (Windows scheduled toast)',
    windowsHas: true,
    android: 'Yes (local alarm channel)',
    androidHas: true,
  },
  {
    feature: 'System-tray operation',
    web: 'No',
    webHas: false,
    windows: 'Yes',
    windowsHas: true,
    android: 'No',
    androidHas: false,
  },
  {
    feature: 'Local data persistence (JSON export/import)',
    web: 'Yes (browser storage)',
    webHas: true,
    windows: 'Yes (app storage)',
    windowsHas: true,
    android: 'Yes (device storage)',
    androidHas: true,
  },
];

function useScrollReveal(delayMs = 0) {
  const ref = useRef<HTMLTableRowElement | HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            window.requestAnimationFrame(() => setVisible(true));
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -32px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const style = delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined;
  return { ref, visible, style };
}

function AnimatedTableRow({
  index,
  children,
}: {
  index: number;
  children: ReactNode;
}) {
  // Pair rows slightly so scrolling reveals rows one-by-one / in gentle pairs.
  const { ref, visible, style } = useScrollReveal((index % 2) * 70);
  return (
    <tr
      ref={ref as React.RefObject<HTMLTableRowElement>}
      style={style}
      className={cn(
        'transition-[opacity,translate] duration-500 ease-[var(--ease-calm)] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
      )}
    >
      {children}
    </tr>
  );
}

function AnimatedComparisonCard({
  index,
  children,
}: {
  index: number;
  children: ReactNode;
}) {
  const { ref, visible, style } = useScrollReveal((index % 2) * 60);
  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      style={style}
      className={cn(
        'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-[opacity,translate] duration-500 ease-[var(--ease-calm)] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
      )}
    >
      {children}
    </div>
  );
}

function CellValue({ has, label }: { has: boolean; label: string }) {
  return (
    <span className="inline-flex items-start gap-2">
      {has ? (
        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
      ) : (
        <Minus className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

export function DownloadPage() {
  const { version, supportedOs, installerFileName, windowsInstallerUrl, installerSizeLabel, codeSigned } =
    SITE_CONFIG.desktopApp;
  const android = SITE_CONFIG.androidApp;
  const linux = SITE_CONFIG.linuxApp;
  const hasRealInstaller = Boolean(windowsInstallerUrl);
  const hasLinuxInstaller = Boolean(linux.downloadUrl);

  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      {/* Header + clean symmetrical platform grid */}
      <section className="relative overflow-x-clip border-b border-[var(--border-subtle)] bg-[var(--bg-void)] pt-28 pb-16 sm:pt-36 sm:pb-24">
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

          {/* Symmetrical 3-column editorial download surface (replaces uneven nested box grid) */}
          <div className="mt-14 grid grid-cols-1 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-sm lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {/* Windows */}
            <SectionReveal className="flex h-full flex-col justify-between p-7 sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                    <Monitor className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    v{version} · {installerSizeLabel ?? 'x64'}
                  </span>
                </div>

                <h2 className="mt-6 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  {SITE_CONFIG.name} for Windows
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">{supportedOs}</p>

                <p className="mt-4 text-sm leading-6 text-[var(--ink-secondary)]">
                  Native Tauri 2 desktop app with full offline support, Focus Lock, and closed-app reminders.
                </p>

                <ul className="mt-5 space-y-2 text-xs text-[var(--ink-secondary)]">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    Distraction Blocker & real app icons
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    System tray & scheduled toast alerts
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    10 themes, 40 tracks & Sound Mixer
                  </li>
                </ul>
              </div>

              <div className="mt-8 space-y-2.5 border-t border-[var(--border-subtle)] pt-5">
                {hasRealInstaller ? (
                  <a
                    href={windowsInstallerUrl!}
                    download={installerFileName}
                    className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download for Windows
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Build Pending
                  </button>
                )}
                <p className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                  {installerFileName} · {codeSigned ? 'Signed' : 'Unsigned'} · No admin
                </p>
              </div>
            </SectionReveal>

            {/* Android */}
            <SectionReveal delayMs={70} className="flex h-full flex-col justify-between p-7 sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                    <Smartphone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    v{android.version} · {android.apkSizeLabel ?? 'APK'}
                  </span>
                </div>

                <h2 className="mt-6 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  Android APK
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">{android.supportedOs}</p>

                <p className="mt-4 text-sm leading-6 text-[var(--ink-secondary)]">
                  Direct-install APK with local notifications, QR device pairing, and offline focus tools.
                </p>

                <ul className="mt-5 space-y-2 text-xs text-[var(--ink-secondary)]">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    Native Distraction Blocker & Usage Access
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    QR camera scanner for Sync Devices
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    10 themes, 40 tracks & local audio import
                  </li>
                </ul>
              </div>

              <div className="mt-8 space-y-2.5 border-t border-[var(--border-subtle)] pt-5">
                <a
                  href={android.apkUrl!}
                  download={android.apkFileName}
                  className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Android APK
                </a>
                <p className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                  {android.apkFileName} · Direct install
                </p>
              </div>
            </SectionReveal>

            {/* Linux */}
            <SectionReveal delayMs={140} className="flex h-full flex-col justify-between p-7 sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--ink-secondary)]">
                    <Laptop className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {hasLinuxInstaller ? (
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                      v{linux.version} · {linux.sizeLabel ?? 'x64'}
                    </span>
                  ) : (
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                      Coming Soon
                    </span>
                  )}
                </div>

                <h2 className="mt-6 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  Linux
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">{linux.supportedOs}</p>

                <p className="mt-4 text-sm leading-6 text-[var(--ink-secondary)]">
                  Native Tauri 2 desktop app with X11 EWMH blocker support, system tray, and offline focus tools.
                </p>

                <ul className="mt-5 space-y-2 text-xs text-[var(--ink-secondary)]">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    X11 EWMH blocker (Wayland reported honestly)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    Tray icon, notify-send & user-level autostart
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                    10 themes, 40 tracks & Sound Mixer
                  </li>
                </ul>
              </div>

              <div className="mt-8 space-y-2.5 border-t border-[var(--border-subtle)] pt-5">
                {hasLinuxInstaller ? (
                  <>
                    <a
                      href={linux.downloadUrl!}
                      download={linux.packageFileName}
                      className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download for Linux
                    </a>
                    {(linux.debUrl || linux.rpmUrl) ? (
                      <div className="flex items-center gap-2">
                        {linux.debUrl ? (
                          <a
                            href={linux.debUrl}
                            download={linux.debFileName}
                            className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'flex-1' })}
                          >
                            .deb ({linux.debSizeLabel})
                          </a>
                        ) : null}
                        {linux.rpmUrl ? (
                          <a
                            href={linux.rpmUrl}
                            download={linux.rpmFileName}
                            className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'flex-1' })}
                          >
                            .rpm ({linux.rpmSizeLabel})
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <a
                    href={linux.workflowUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClasses({ variant: 'secondary', size: 'md', className: 'w-full' })}
                  >
                    Linux Build Workflow
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                <p className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                  {hasLinuxInstaller
                    ? `${linux.packageFileName} · CI built (runtime test pending)`
                    : `${linux.packageFormats} · Binary not published yet`}
                </p>
              </div>
            </SectionReveal>
          </div>
        </Container>
      </section>

      {/* Platform comparison table with per-row staggered scroll animation */}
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
              The browser version covers the full timer, scheduling, themes, and offline audio. Native OS protections like Distraction Blocker, Focus Lock, and closed-app reminders require the Windows or Android app.
            </p>
          </SectionReveal>

          {/* Desktop & tablet table */}
          <div className="mt-10 hidden overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-well)] text-xs font-medium text-[var(--ink-muted)]">
                <tr>
                  <th scope="col" className="px-6 py-4">Feature</th>
                  <th scope="col" className="px-5 py-4">Website</th>
                  <th scope="col" className="px-5 py-4 text-[var(--accent-teal)]">Windows App</th>
                  <th scope="col" className="px-5 py-4 text-[var(--accent-teal)]">Android App</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {COMPARISON_ROWS.map((row, index) => (
                  <AnimatedTableRow key={row.feature} index={index}>
                    <th scope="row" className="px-6 py-4 font-medium text-[var(--ink-primary)]">
                      {row.feature}
                    </th>
                    <td className="px-5 py-4 text-[var(--ink-secondary)]">
                      <CellValue has={row.webHas} label={row.web} />
                    </td>
                    <td className="px-5 py-4 text-[var(--ink-primary)]">
                      <CellValue has={row.windowsHas} label={row.windows} />
                    </td>
                    <td className="px-5 py-4 text-[var(--ink-primary)]">
                      <CellValue has={row.androidHas} label={row.android} />
                    </td>
                  </AnimatedTableRow>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked comparison cards */}
          <div className="mt-8 space-y-3 sm:hidden">
            {COMPARISON_ROWS.map((row, index) => (
              <AnimatedComparisonCard key={row.feature} index={index}>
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
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[var(--accent-teal)]">Android</dt>
                    <dd className="text-right text-[var(--ink-primary)]">{row.android}</dd>
                  </div>
                </dl>
              </AnimatedComparisonCard>
            ))}
          </div>

          <p className="mt-6 text-xs leading-5 text-[var(--ink-muted)]">
            Browser and desktop storage are separate and do not sync automatically — use JSON export/import in Settings or pair devices with QR codes in Sync Devices.
          </p>
        </Container>
      </section>

      {/* Quiet final CTA */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-void)] py-14 sm:py-20">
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
            ) : null}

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
