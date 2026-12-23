import { MissingDemo, SupporterPage } from '@/features/demo/PublicPages';
import { supporters } from '@/features/demo/data';

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const match = supporters.find(item => item.slug === username);
  return match ? <SupporterPage person={match} /> : <MissingDemo />;
}
