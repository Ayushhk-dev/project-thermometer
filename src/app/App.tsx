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
