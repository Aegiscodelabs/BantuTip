import { CampaignPage, MissingDemo } from '@/features/demo/PublicPages';
import { isCampaign } from '@/features/demo/data';

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ report?: string }> }) {
  const [{ slug }, { report }] = await Promise.all([params, searchParams]);
  return isCampaign(slug) ? <CampaignPage slug={slug} empty={report === 'empty'} /> : <MissingDemo />;
}
