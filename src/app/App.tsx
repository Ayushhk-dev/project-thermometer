import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LandingPage } from '@/modules/landing';
import { DownloadPage } from '@/modules/download';
import { StudyDashboardRoutes } from '@/modules/study-app';
import { NotFoundPage, PrivacyPage } from '@/modules/legal';
import { Footer, Navbar } from '@/shared/layout';
import { SkipLink } from '@/shared/ui';
import { SITE_CONFIG } from '@/shared/constants/site';
import { isDesktopEntryMode } from '@/shared/platform/desktop';
import { registerPublicWebMcpTools } from '@/shared/platform/webmcp';

const ROUTE_SEO: Record<string, { title: string; description: string; path: string }> = {
  '/': {
    title: 'Thermometer — Plan the work. Hold the focus. Make time count.',
    description:
      'Thermometer is a free, local-first study planner and Pomodoro timer for Web, Windows, and Android. Schedule tasks, track productivity analytics, and work without ads or accounts.',
    path: '/',
  },
  '/download': {
    title: 'Download Thermometer — Windows & Android Installers',
    description:
      'Download the free Windows x64 installer or Android APK for Thermometer. Local-first study timer, task scheduler, offline audio, and native Distraction Blocker.',
    path: '/download',
  },
  '/privacy': {
    title: 'Privacy Notice — Thermometer',
    description:
      'Thermometer collects zero tracking scripts, zero cookies, and requires no account. All timers, schedules, and analytics stay locally on your device.',
    path: '/privacy',
  },
  '/app': {
    title: 'Thermometer Workspace — Study Timer, Schedule & Analytics',
    description:
      'Launch the local-first Thermometer study timer, weekly task scheduler, analytics dashboard, offline audio mixer, and Workspaces right in your browser.',
    path: '/app',
  },
};

function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    registerPublicWebMcpTools();
  }, []);

  useEffect(() => {
    const cleanPath = pathname.startsWith('/app') ? '/app' : pathname;
    const meta = ROUTE_SEO[cleanPath] ?? ROUTE_SEO['/']!;
    document.title = meta.title;

    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', meta.description);

    const canonicalUrl = `https://project-thermometer.vercel.app${meta.path}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [pathname]);

  return null;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (hash) {
      const targetId = hash.slice(1);
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  return null;
}

export function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const desktopEntry = isDesktopEntryMode();
  const isDashboard =
    desktopEntry ||
    location.pathname === SITE_CONFIG.routes.studyApp ||
    location.pathname.startsWith(`${SITE_CONFIG.routes.studyApp}/`);

  if (isDashboard) {
    return (
      <div className="flex min-h-svh flex-col bg-[var(--bg-void)] text-[var(--ink-primary)]">
        <SkipLink />
        <SeoManager />
        <ScrollManager />
        <Routes>
          <Route path={`${SITE_CONFIG.routes.studyApp}/*`} element={<StudyDashboardRoutes />} />
          {desktopEntry ? (
            <Route path="*" element={<Navigate to={SITE_CONFIG.routes.studyApp} replace />} />
          ) : null}
        </Routes>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col bg-[var(--bg-void)] text-[var(--ink-primary)]">
      <div inert={menuOpen}>
        <SkipLink />
      </div>
      <SeoManager />
      <ScrollManager />
      <Navbar menuOpen={menuOpen} onMenuOpenChange={setMenuOpen} />
      <div inert={menuOpen} className="flex-1">
        <Routes>
          <Route path={SITE_CONFIG.routes.home} element={<LandingPage />} />
          <Route path={SITE_CONFIG.routes.download} element={<DownloadPage />} />
          <Route path={SITE_CONFIG.routes.privacy} element={<PrivacyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
      <Footer inert={menuOpen} />
    </div>
  );
}
