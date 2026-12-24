import { Link } from 'react-router-dom';
import { ArrowUpRight, Download } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { Container, SectionReveal, buttonClasses } from '@/shared/ui';
import { ProductPreview } from '../components/ProductPreview';
import { heroStyles } from './HeroSection.styles';

export function HeroSection() {
  return (
    <section id="top" className={heroStyles.section} aria-labelledby="hero-heading">
      {/* Preserved underwater light texture anchored at top, fading cleanly to --bg-void */}
      <div className={heroStyles.bgLayer} aria-hidden="true">
        <img
          src={SITE_CONFIG.assets.heroBackground}
          alt=""
          width={3370}
          height={1720}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className={heroStyles.bgImage}
        />
        <div className={heroStyles.scrimTop} />
        <div className={heroStyles.scrimLeft} />
        <div className="atmosphere-grain absolute inset-0 opacity-[0.05] mix-blend-overlay" />
      </div>

      <Container className={heroStyles.content}>
        <SectionReveal className="max-w-3xl">
          <h1 id="hero-heading" className={heroStyles.headline}>
            Plan the work.
            <br />
            Hold the focus.
            <br />
            Make time count.
          </h1>

          <p className={heroStyles.subtitle}>
            {SITE_CONFIG.name} brings customizable focus timers, calm weekly scheduling, atmospheric themes, local ambient audio, and quiet progress review into one space designed for deep study.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to={SITE_CONFIG.routes.download}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full sm:w-auto' })}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download
            </Link>

            <Link
              to={SITE_CONFIG.routes.studyApp}
              className={buttonClasses({ variant: 'secondary', size: 'lg', className: 'w-full sm:w-auto' })}
            >
              Launch in Web
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-4 text-xs text-[var(--ink-muted)]">
            No account needed to explore. Always free, with zero advertisements.
          </p>
        </SectionReveal>

        {/* Representative tabbed product preview rising cleanly into the lower viewport */}
        <SectionReveal variant="scale-in" delayMs={100} className="mt-10 sm:mt-14">
          <ProductPreview />
        </SectionReveal>
      </Container>
    </section>
  );
}
