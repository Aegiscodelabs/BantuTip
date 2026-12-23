import { Auth } from '@/features/demo/Account';
import { StreamerAuth } from '@/features/sprint2/StreamerAccount';

export default async function Register({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  return (await searchParams).mode === 'classic' ? <Auth register /> : <StreamerAuth register />;
}
