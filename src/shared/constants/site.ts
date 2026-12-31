export interface INavItem {
  label: string;
  href: string;
}

export const SITE_CONFIG = {
  /** Temporary public-facing product name. Update here to rename across the site. */
  name: 'Thermometer',
  tagline: 'Plan the work. Hold the focus. Make time count.',
  copyrightYear: 2026,
  routes: {
    home: '/',
    studyApp: '/app',
    download: '/download',
    privacy: '/privacy',
  },
  desktopApp: {
    version: '0.1.0',
    supportedOs: 'Windows 10 / 11 (x64)',
    installerFileName: 'Thermometer-Setup-x64.exe',
    /** Real compiled Tauri 2 NSIS installer copied from platforms/windows/src-tauri/target/release/bundle/nsis/. */
    windowsInstallerUrl: '/downloads/Thermometer-Setup-x64.exe' as string | null,
    installerSizeLabel: '7.40 MB' as string | null,
    codeSigned: false,
  },
  androidApp: {
    version: '1.0',
    supportedOs: 'Android',
    apkFileName: 'Thermometer-Android-v1.0.apk',
    apkUrl: '/downloads/Thermometer-Android-v1.0.apk' as string | null,
    apkSizeLabel: '10.63 MB' as string | null,
  },
  linuxApp: {
    version: '2.0.0',
    supportedOs: 'Ubuntu 22.04+ / Debian 12+ / Fedora (x64)',
    packageFormats: 'AppImage · .deb · .rpm',
    packageFileName: 'Thermometer-Linux-x64.AppImage',
    /** Set to '/downloads/...' once built by GitHub Actions and copied into public/downloads/. */
    downloadUrl: null as string | null,
    sizeLabel: null as string | null,
    workflowUrl: 'https://github.com/Ayushhk-dev/project-thermometer/actions/workflows/build-linux.yml',
  },
  assets: {
    heroBackground: '/images/underwater-hero.jpg',
    hourglass: '/images/hourglass.png',
    appIcon: '/images/icon.png',
  },
  navItems: [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'FAQ', href: '#faq' },
  ] satisfies readonly INavItem[],
  featureLinks: [
    { id: 'focus-timer', title: 'Focus timer' },
    { id: 'study-together', title: 'Study Together' },
    { id: 'distraction-blocker', title: 'Distraction blocker' },
    { id: 'smart-scheduling', title: 'Smart scheduling' },
    { id: 'analytics', title: 'Analytics' },
    { id: 'session-history', title: 'Session history' },
    { id: 'customization', title: 'Customization' },
    { id: 'atmospheric-themes', title: 'Atmospheric themes' },
    { id: 'focus-sounds', title: 'Focus sounds' },
  ] as const,
} as const;
