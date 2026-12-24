import { HeroSection } from '../../sections/HeroSection';
import { PhilosophySection } from '../../sections/PhilosophySection';
import { FeatureShowcaseSection } from '../../sections/FeatureShowcaseSection';
import { FreeForeverSection } from '../../sections/FreeForeverSection';
import { HowItWorksSection } from '../../sections/HowItWorksSection';
import { FaqSection } from '../../sections/FaqSection';
import { FinalCtaSection } from '../../sections/FinalCtaSection';

export function LandingPage() {
  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <HeroSection />
      <PhilosophySection />
      <FeatureShowcaseSection />
      <FreeForeverSection />
      <HowItWorksSection />
      <FaqSection />
      <FinalCtaSection />
    </main>
  );
}
