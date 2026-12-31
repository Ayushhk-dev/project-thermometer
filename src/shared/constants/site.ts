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
    version: '2.0.0',
    supportedOs: 'Windows 10 / 11 (x64)',
    installerFileName: 'thermometer_v2.0-setup.exe',
    /** Hosted via GitHub Releases v2.0.0. */
    windowsInstallerUrl:
      'https://github.com/Ayushhk-dev/project-thermometer/releases/download/v2.0.0/thermometer_v2.0-setup.exe' as string | null,
    installerSizeLabel: '7.67 MB' as string | null,
    codeSigned: false,
  },
  androidApp: {
    version: '2.0.0',
    supportedOs: 'Android',
    apkFileName: 'thermometer_v2.0-android.apk',
    apkUrl:
      'https://github.com/Ayushhk-dev/project-thermometer/releases/download/v2.0.0/thermometer_v2.0-android.apk' as string | null,
    apkSizeLabel: '11.13 MB' as string | null,
  },
  linuxApp: {
    version: '2.0.0',
    supportedOs: 'Ubuntu 22.04+ / Debian 12+ / Fedora (x64)',
    packageFormats: 'AppImage · .deb · .rpm',
    packageFileName: 'Thermometer-Linux-x64.AppImage',
    downloadUrl:
      'https://github.com/Ayushhk-dev/project-thermometer/releases/download/v2.0.0/Thermometer-Linux-x64.AppImage' as string | null,
    sizeLabel: '83.30 MB' as string | null,
    debFileName: 'Thermometer-Linux-x64.deb',
    debUrl:
      'https://github.com/Ayushhk-dev/project-thermometer/releases/download/v2.0.0/Thermometer-Linux-x64.deb' as string | null,
    debSizeLabel: '8.27 MB' as string | null,
    rpmFileName: 'Thermometer-Linux-x64.rpm',
    rpmUrl:
      'https://github.com/Ayushhk-dev/project-thermometer/releases/download/v2.0.0/Thermometer-Linux-x64.rpm' as string | null,
    rpmSizeLabel: '8.28 MB' as string | null,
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
