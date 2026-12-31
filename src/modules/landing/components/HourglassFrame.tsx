import { SITE_CONFIG } from '@/shared/constants/site';

/**
 * Non-destructively presents the opaque warm-obsidian hourglass.png asset.
 * Because the source PNG has 0% transparent pixels and a warm-lit lower-left
 * corner (#694721), we frame the subject on a matching #060504 obsidian surface
 * with radial masking and soft edge scrims so zero rectangular edges appear
 * while keeping the wooden base and brass feet legible.
 */
export function HourglassFrame() {
  return (
    <div className="relative mx-auto w-full max-w-[480px] select-none overflow-hidden bg-[var(--bg-obsidian)]">
      {/* Subtle warm radial back-glow echoing the studio lighting naturally */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_50%_52%,var(--overlay-brass-glow),transparent_72%)]"
      />

      {/* Framed crop centered around the hourglass subject (x≈28%, y≈50% of 1216×808 PNG) */}
      <div className="relative aspect-[6/5] w-full overflow-hidden">
        <picture>
          <source srcSet="/images/hourglass.webp" type="image/webp" />
          <img
            src={SITE_CONFIG.assets.hourglass}
            alt="Warm wood and brass hourglass resting in quiet shadow as sand falls between glass bulbs"
            width={1216}
            height={808}
            loading="lazy"
            decoding="async"
            className="hourglass-mask h-full w-full object-cover object-[28%_50%]"
          />
        </picture>

        {/* Soft perimeter vignettes dissolve opaque dark edges seamlessly into #060504 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_58%_60%_at_48%_50%,transparent_44%,var(--overlay-obsidian-fade)_76%,var(--bg-obsidian)_98%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[var(--bg-obsidian)] via-[var(--overlay-obsidian-fade)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[var(--bg-obsidian)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[var(--bg-obsidian)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[var(--bg-obsidian)] to-transparent"
        />
      </div>
    </div>
  );
}
