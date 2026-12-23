import { Auth } from '@/features/demo/Account';
import { StreamerAuth } from '@/features/sprint2/StreamerAccount';

export default async function Login({ searchParams }: { searchParams: Promise<{ mode?: string; returnTo?: string }> }) {
  const { mode, returnTo } = await searchParams;
  return mode === 'classic' || mode === 'switch'
    ? <Auth mode={mode} returnTo={returnTo} />
    : <StreamerAuth register={false} returnTo={returnTo} />;
}
