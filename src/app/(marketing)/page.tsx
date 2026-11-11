import { HeroSection } from '@/components/marketing/HeroSection';
import { CampaignSection } from '@/components/marketing/CampaignSection';
import { HowItWorks } from '@/components/marketing/HowItWorks';
import { StudioShowcase } from '@/components/marketing/StudioShowcase';
import { UnifiedVision } from '@/components/marketing/UnifiedVision';
import { FaqSection } from '@/components/marketing/FaqSection';
import { CtaBanner } from '@/components/marketing/CtaBanner';

export default function HomePage() {
  return (
    <main className="space-y-4">
      <HeroSection />
      <CampaignSection />
      <HowItWorks />
      <StudioShowcase />
      <UnifiedVision />
      <FaqSection />
      <CtaBanner />
    </main>
  );
}
