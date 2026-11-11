import { Metadata } from 'next';
import { OverlayStudio } from '@/features/overlay-builder/OverlayStudio';

interface PageProps {
  params: Promise<{
    streamerSlug: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { streamerSlug } = await params;
  return {
    title: `Studio Kustomisasi OBS (${streamerSlug}) - Bantutip`,
    description: 'Atur widget notifikasi donasi dan target capaian untuk OBS Studio.',
  };
}

export default async function CustomizePage({ params }: PageProps) {
  const { streamerSlug } = await params;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <OverlayStudio streamerSlug={streamerSlug} />
    </main>
  );
}

