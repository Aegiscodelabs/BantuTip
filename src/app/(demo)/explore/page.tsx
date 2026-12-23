import { Explore } from '@/features/demo/Explore';

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; q?: string; topic?: string }> }) {
  return <Explore {...await searchParams} />;
}
