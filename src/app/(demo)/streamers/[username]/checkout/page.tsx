import { Checkout } from '@/features/demo/Checkout';
import { streamerRecipient } from '@/features/demo/checkoutRecipients';
import { MissingDemo } from '@/features/demo/PublicPages';
import { isStreamer } from '@/features/demo/data';
import { Support } from '@/features/sprint2/Support';

export default async function Page({ params, searchParams }: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ state?: string; mode?: string }>;
}) {
  const [{ username }, { state, mode }] = await Promise.all([params, searchParams]);
  if (mode === 'classic' || (username !== 'rakalive' && isStreamer(username))) {
    return isStreamer(username) ? <Checkout recipient={streamerRecipient(username)} requestedState={state} classic={mode === 'classic'} /> : <MissingDemo />;
  }
  return <Support slug={username} checkout requestedState={typeof state === 'string' ? state : undefined} />;
}
