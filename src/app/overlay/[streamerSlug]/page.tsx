import { Metadata } from 'next';
import { OverlayRuntimeView } from '@/features/overlay-builder/OverlayRuntimeView';
import { Sprint2Runtime } from '@/features/sprint2/Sprint2Runtime';
import '../../(demo)/sprint2.css';

interface PageProps {
  params: Promise<{
    streamerSlug: string;
  }>;
  searchParams: Promise<{ mode?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { streamerSlug } = await params;
  return {
    title: `Overlay Siaran: ${streamerSlug} - Cengkring`,
    description: 'OBS Browser Source overlay runtime untuk Cengkring.',
  };
}

export default async function OverlayPage({ params, searchParams }: PageProps) {
  const [{ streamerSlug }, { mode }] = await Promise.all([params, searchParams]);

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
      {mode === 'sprint2' ? <Sprint2Runtime slug={streamerSlug} /> :
        streamerSlug === 'demo' ? <OverlayRuntimeView streamerSlug={streamerSlug} /> :
          <p role="status" className="inline-block bg-white text-slate-900 rounded-lg m-4 p-3">Overlay demo tidak ditemukan</p>}
    </div>
  );
}

