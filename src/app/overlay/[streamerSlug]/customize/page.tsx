import { notFound, redirect } from 'next/navigation';
import { studioPath } from '@/features/demo/data';

export default async function CustomizePage({ params }: { params: Promise<{ streamerSlug: string }> }) {
  if ((await params).streamerSlug !== 'demo') notFound();
  redirect(studioPath);
}
