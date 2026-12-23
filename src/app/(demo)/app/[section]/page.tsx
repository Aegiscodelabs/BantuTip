import { notFound } from 'next/navigation';
import { StreamerApp } from '@/features/sprint2/StreamerApp';

export default async function Page({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { section } = await params;
  if (section === 'balance') return <StreamerApp section="balance" withdraw={(await searchParams).view === 'withdraw'} />;
  if (section === 'payout') return <StreamerApp section="payout" />;
  notFound();
}
