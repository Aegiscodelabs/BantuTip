export const rupiah = (value: number) => 'Rp' + new Intl.NumberFormat('id-ID').format(value);

export const supporters = [
  { slug: 'arunaputri', name: 'Aruna Putri', initials: 'AP', total: 25000000, rank: 1 },
  { slug: 'bimasatria', name: 'Bima Satria', initials: 'BS', total: 20000000, rank: 2 },
  { slug: null, name: 'Anonim', initials: '?', total: 15000000, rank: 3 },
  { slug: 'citradewi', name: 'Citra Dewi', initials: 'CD', total: 10000000, rank: 4 },
] as const;

export const streamers = {
  rakalive: { name: 'RakaLive', initials: 'RL', total: 12500000, amounts: [5000000, 3500000, 2500000, 1500000], order: [0, 1, 2, 3] },
  naraplay: { name: 'NaraPlay', initials: 'NP', total: 14500000, amounts: [4000000, 4500000, 3500000, 2500000], order: [1, 0, 2, 3] },
} as const;

export const campaigns = {
  'air-bersih-untuk-sumba': {
    name: 'Air Bersih untuk Sumba', foundation: 'Yayasan Mata Air', total: 24000000, target: 40000000, paid: 15000000,
    title: 'Air dekat. Harapan tumbuh.', story: 'Dukunganmu membantu pengadaan sumur dan penampungan air agar 120 keluarga tidak perlu menempuh perjalanan jauh setiap hari.',
    impact: 'untuk 120 keluarga', image: '/demo/air.jpg', amounts: [10000000, 7000000, 4000000, 3000000], ranks: [1, 2, 3, 4],
  },
  'sekolah-pelita': {
    name: 'Sekolah Pelita', foundation: 'Yayasan Pelita', total: 19000000, target: 30000000, paid: null,
    title: 'Ruang belajar, masa depan baru.', story: 'Dukunganmu membantu perbaikan ruang kelas dan sarana belajar di Sekolah Pelita.',
    impact: 'untuk sarana belajar', image: '/demo/school.jpg', amounts: [6000000, 5000000, 5000000, 3000000], ranks: [1, 2, 2, 4],
  },
} as const;

export const evidence = [
  { id: 'BKT-SIM-04', day: '04 Nov 2026', title: 'Persiapan lokasi & pekerjaan sumur', amount: 8000000 },
  { id: null, day: '07 Nov 2026', title: 'Pompa dan instalasi penampungan', amount: 5000000 },
  { id: 'BKT-SIM-10', day: '10 Nov 2026', title: 'Pengiriman material ke lokasi', amount: 2000000 },
] as const;

export type CampaignSlug = keyof typeof campaigns;
export type StreamerSlug = keyof typeof streamers;
export type DemoRole = 'supporter' | 'streamer';

export function isCampaign(slug: string): slug is CampaignSlug {
  return Object.hasOwn(campaigns, slug);
}
export function isStreamer(slug: string): slug is StreamerSlug {
  return Object.hasOwn(streamers, slug);
}
export const studioPath = '/app/streamer/obs';
export const campaignPath = '/charity/air-bersih-untuk-sumba';
export const profilePath = '/app/profile';

export function safeReturnTo(value?: string) {
  return value === studioPath || value === profilePath || value === '/app/security' ? value : profilePath;
}
