import { campaigns, streamers, type CampaignSlug, type StreamerSlug } from './data';
import type { CheckoutRecipient } from './Checkout';

export function campaignRecipient(slug: CampaignSlug): CheckoutRecipient {
  const campaign = campaigns[slug];
  const detailRoute = '/charity/' + slug;
  return {
    name: campaign.name,
    subtitle: campaign.foundation + ' · Charity',
    thumbnail: slug === 'air-bersih-untuk-sumba' ? { src: '/demo/air.png', width: 72, height: 41 } : undefined,
    detailRoute,
    secondaryAction: { href: detailRoute + '#transparansi', label: 'Lihat penggunaan dana' },
    attemptId: slug === 'air-bersih-untuk-sumba' ? 'BT-DEMO-C01' : 'BT-DEMO-C02',
    messageHint: slug === 'air-bersih-untuk-sumba' ? 'Semoga air bersih segera mengalir.' : 'Semoga ruang belajar baru segera terwujud.',
  };
}

export function streamerRecipient(username: StreamerSlug): CheckoutRecipient {
  const streamer = streamers[username];
  const detailRoute = '/streamers/' + username;
  return {
    name: streamer.name,
    subtitle: '@' + username + ' · Streamer',
    thumbnail: username === 'rakalive' ? { src: '/demo/raka.jpg', width: 72, height: 108 } : { src: '/demo/studio.jpg', width: 72, height: 48 },
    detailRoute,
    secondaryAction: { href: detailRoute + '#pendukung', label: 'Lihat pendukung' },
    attemptId: username === 'rakalive' ? 'BT-DEMO-S01' : 'BT-DEMO-S02',
    messageHint: 'Terus berkarya, ' + streamer.name + '!',
  };
}
