import { campaignRecipient } from '@/features/demo/checkoutRecipients';
import { Checkout } from '@/features/demo/Checkout';
import { MissingDemo } from '@/features/demo/PublicPages';
import { isCampaign } from '@/features/demo/data';

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ state?: string }> }) {
  const [{ slug }, { state }] = await Promise.all([params, searchParams]);
  return isCampaign(slug) ? <Checkout recipient={campaignRecipient(slug)} requestedState={state} /> : <MissingDemo />;
}
