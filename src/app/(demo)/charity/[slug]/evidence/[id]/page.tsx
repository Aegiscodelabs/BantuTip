import { EvidencePage, MissingDemo } from '@/features/demo/PublicPages';
import { evidence } from '@/features/demo/data';

export default async function Page({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  return slug === 'air-bersih-untuk-sumba' && evidence.some(item => item.id === id) ? <EvidencePage selected={id} /> : <MissingDemo />;
}
