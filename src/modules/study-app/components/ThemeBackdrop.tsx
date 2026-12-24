import type { ThemeBackgroundMode, ThemeId } from '../types/domain';
import { cn } from '@/shared/utils/cn';

export interface IThemeBackdropProps {
  themeId: ThemeId;
  mode: ThemeBackgroundMode;
  isBreak?: boolean;
  calmMode?: boolean;
}

/**
 * Full-bleed atmospheric backdrop powering each Thermometer theme world.
 * Uses only local assets (/images/underwater-hero.jpg, /images/hourglass.png)
 * and zero-request layered SVG/CSS atmospheric lighting.
 */
export function ThemeBackdrop({
  themeId,
  mode,
  isBreak = false,
  calmMode = false,
}: IThemeBackdropProps) {
  const showArtwork = mode === 'artwork';
  const showAtmosphere = mode !== 'minimal';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg-void)] transition-colors duration-300"
    >
      {/* ABYSS — Deep underwater sanctuary */}
      {themeId === 'abyss' ? (
        <>
          {showArtwork ? (
            <img
              src="/images/underwater-hero.jpg"
              alt=""
              className={cn(
                'h-full w-full object-cover object-center transition-opacity duration-500',
                calmMode ? 'opacity-35' : isBreak ? 'opacity-30' : 'opacity-46',
              )}
            />
          ) : null}
          {showAtmosphere ? (
            <>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_78%_58%_at_50%_18%,rgba(34,116,124,0.34),transparent_72%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_95%,rgba(14,48,54,0.45),transparent_75%)]" />
            </>
          ) : null}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,8,10,0.52)_0%,rgba(4,8,10,0.34)_44%,rgba(4,8,10,0.82)_100%)]" />
        </>
      ) : null}

      {/* FOREST — Botanical twilight canopy (inline SVG silhouettes, zero external URLs) */}
      {themeId === 'forest' ? (
        <>
          {showAtmosphere ? (
            <>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_72%_52%_at_22%_14%,rgba(74,132,88,0.28),transparent_68%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_46%_at_78%_28%,rgba(54,108,74,0.24),transparent_72%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_44%_at_50%_100%,rgba(28,62,40,0.42),transparent_70%)]" />
            </>
          ) : null}
          {showArtwork ? (
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMax slice"
              className={cn(
                'absolute inset-0 h-full w-full transition-opacity duration-500',
                calmMode ? 'opacity-30' : isBreak ? 'opacity-38' : 'opacity-52',
              )}
            >
              {/* Soft moonlight canopy beams */}
              <polygon points="180,0 440,0 690,900 320,900" fill="rgba(134,194,152,0.045)" />
              <polygon points="820,0 1010,0 1240,900 940,900" fill="rgba(134,194,152,0.035)" />
              {/* Distant ridge mist */}
              <path
                d="M0 640 C240 580 420 650 680 610 C960 568 1180 630 1440 590 L1440 900 L0 900 Z"
                fill="rgba(22,44,30,0.45)"
              />
              {/* Botanical silhouette hills & layered pines */}
              <path
                d="M0 720 C260 670 460 735 760 695 C1060 655 1260 710 1440 680 L1440 900 L0 900 Z"
                fill="rgba(12,26,17,0.72)"
              />
              <g fill="rgba(8,18,12,0.88)">
                <path d="M90 900 L118 690 L146 900 Z" />
                <path d="M135 900 L170 630 L205 900 Z" />
                <path d="M190 900 L215 720 L240 900 Z" />
                <path d="M1190 900 L1220 685 L1250 900 Z" />
                <path d="M1245 900 L1285 605 L1325 900 Z" />
                <path d="M1315 900 L1348 675 L1381 900 Z" />
              </g>
              {/* Soft upper branch framing */}
              <path
                d="M0 0 L340 0 C260 46 180 62 96 108 C54 130 22 162 0 186 Z"
                fill="rgba(9,19,13,0.62)"
              />
              <path
                d="M1440 0 L1110 0 C1195 54 1278 66 1364 120 C1400 142 1424 166 1440 190 Z"
                fill="rgba(9,19,13,0.58)"
              />
            </svg>
          ) : null}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,11,8,0.44)_0%,rgba(6,11,8,0.22)_46%,rgba(6,11,8,0.74)_100%)]" />
        </>
      ) : null}

      {/* AURORA — Nocturnal polar sky ribbons */}
      {themeId === 'aurora' ? (
        <>
          {showAtmosphere ? (
            <>
              <div
                className={cn(
                  'aurora-ribbon absolute -top-24 -left-1/4 h-[62%] w-[150%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(102,158,246,0.26)_0%,rgba(128,94,214,0.18)_38%,transparent_72%)] blur-3xl',
                  calmMode ? 'opacity-60' : 'opacity-95',
                )}
              />
              <div
                className={cn(
                  'aurora-ribbon-slow absolute -right-1/4 bottom-[-14%] h-[55%] w-[135%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(88,198,214,0.16)_0%,rgba(116,90,204,0.18)_42%,transparent_74%)] blur-3xl',
                  calmMode ? 'opacity-50' : 'opacity-90',
                )}
              />
            </>
          ) : null}
          {showArtwork ? (
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full opacity-50"
            >
              <g fill="#e4ecff">
                <circle cx="140" cy="110" r="1.2" opacity="0.55" />
                <circle cx="290" cy="210" r="1" opacity="0.35" />
                <circle cx="420" cy="80" r="1.4" opacity="0.5" />
                <circle cx="620" cy="150" r="0.9" opacity="0.4" />
                <circle cx="810" cy="95" r="1.2" opacity="0.6" />
                <circle cx="960" cy="230" r="1" opacity="0.35" />
                <circle cx="1110" cy="120" r="1.5" opacity="0.52" />
                <circle cx="1290" cy="185" r="1.1" opacity="0.45" />
                <circle cx="195" cy="360" r="0.9" opacity="0.28" />
                <circle cx="1210" cy="340" r="1.1" opacity="0.32" />
                <circle cx="510" cy="310" r="0.8" opacity="0.25" />
                <circle cx="1040" cy="380" r="0.9" opacity="0.28" />
              </g>
            </svg>
          ) : null}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,8,19,0.40)_0%,rgba(6,8,19,0.22)_46%,rgba(6,8,19,0.78)_100%)]" />
        </>
      ) : null}

      {/* EMBER — Warm nocturnal study desk */}
      {themeId === 'ember' ? (
        <>
          {showAtmosphere ? (
            <>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_50%_at_72%_44%,rgba(196,130,68,0.22),transparent_70%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_54%_42%_at_24%_22%,rgba(140,86,42,0.18),transparent_72%)]" />
            </>
          ) : null}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,6,5,0.52)_0%,rgba(8,6,5,0.34)_48%,rgba(8,6,5,0.82)_100%)]" />
        </>
      ) : null}

      {/* Subtle atmospheric break cool-down veil */}
      {isBreak ? (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_50%_0%,var(--accent-break-soft),transparent_68%)]" />
      ) : null}

      {/* Delicate inline SVG film grain (zero network requests) */}
      {showAtmosphere ? <div className="atmosphere-grain absolute inset-0 opacity-[0.045]" /> : null}
    </div>
  );
}
