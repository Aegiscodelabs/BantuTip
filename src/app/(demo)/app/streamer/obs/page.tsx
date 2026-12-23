import { AccountEntry } from '@/features/sprint2/AccountEntry';

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  return <AccountEntry section="studio" classic={(await searchParams).mode === 'classic'} />;
}
