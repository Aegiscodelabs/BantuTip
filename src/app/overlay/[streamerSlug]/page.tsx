import { Metadata } from 'next';
import { OverlayRuntimeView } from '@/features/overlay-builder/OverlayRuntimeView';

interface PageProps {
  params: Promise<{
    streamerSlug: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { streamerSlug } = await params;
  return {
    title: `Overlay Siaran: ${streamerSlug} - Bantutip`,
    description: 'OBS Browser Source overlay runtime untuk Bantutip.',
  };
}

export default async function OverlayPage({ params }: PageProps) {
  const { streamerSlug } = await params;

  return (
    <div className="obs-overlay-body min-h-screen w-full relative overflow-hidden bg-transparent select-none">
      <style>{`
        html, body {
          background-color: transparent !important;
          background-image: none !important;
          background: transparent !important;
          overflow: hidden !important;
          margin: 0 !important;
          padding: 0 !important;
        }
      `}</style>
      <OverlayRuntimeView streamerSlug={streamerSlug} />
    </div>
  );
}

