import { notFound } from 'next/navigation';
import { Onboarding } from '@/features/sprint2/StreamerAccount';

const steps = ['profile', 'identity', 'payout', 'review'];
export const metadata = { title: 'Onboarding Streamer | Cengkring' };

export default async function OnboardingPage({ params }: { params: Promise<{ step: string }> }) {
  const step = steps.indexOf((await params).step);
  if (step === -1) notFound();
  return <Onboarding step={step} />;
}
