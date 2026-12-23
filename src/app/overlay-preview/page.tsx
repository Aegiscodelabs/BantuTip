import { Metadata } from 'next';
import { OverlayStudio } from '@/features/overlay-builder/OverlayStudio';

export const metadata: Metadata = {
  title: 'Pratinjau & Pengujian Overlay - Cengkring',
  description: 'Halaman pengujian internal untuk widget overlay OBS Cengkring.',
};

export default function OverlayPreviewPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <OverlayStudio streamerSlug="demo" />
    </main>
  );
}

