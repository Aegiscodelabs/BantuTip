import { redirect } from 'next/navigation';
import { MissingDemo, StreamerPage } from '@/features/demo/PublicPages';
import { isStreamer } from '@/features/demo/data';
import { Support } from '@/features/sprint2/Support';

export default async function Page({ params, searchParams }: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ support?: string; mode?: string }>;
}) {
  const [{ username }, { support, mode }] = await Promise.all([params, searchParams]);
  if (support === 'unavailable') redirect('/streamers/' + username + '/checkout');
  if (mode === 'classic' || (username !== 'rakalive' && isStreamer(username))) {
    return isStreamer(username) ? <StreamerPage slug={username} classic={mode === 'classic'} /> : <MissingDemo />;
  }
  return <Support slug={username} />;
}
