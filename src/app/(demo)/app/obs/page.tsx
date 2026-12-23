import { redirect } from 'next/navigation';
import { studioPath } from '@/features/demo/data';

export default async function ObsAlias({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const incoming = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(incoming)) {
    if (/^[a-z][a-z0-9_-]{0,39}$/i.test(key) && typeof value === 'string' && /^[a-z0-9_-]{1,80}$/i.test(value)) query.set(key, value);
  }
  redirect(studioPath + (query.size ? '?' + query : ''));
}
