import { notFound } from 'next/navigation';
import { services } from '@/data/pricing';
import { meta } from '@/components/studio/Editorial';
import ServiceDetail from '@/components/studio/ServiceDetail';
type Props = { params: Promise<{ service: string }> };
const additional = services.filter(
  (s) => s.href.startsWith('/services/') && !['google', 'localSeo', 'social'].includes(s.id),
);
export const generateStaticParams = () => additional.map((s) => ({ service: s.href.split('/')[2] }));
export async function generateMetadata({ params }: Props) {
  const { service } = await params;
  const item = additional.find((s) => s.href === '/services/' + service);
  return item ? meta(item.href, item.title + ' in India', item.description, item.image) : {};
}
export default async function Page({ params }: Props) {
  const { service } = await params;
  const item = additional.find((s) => s.href === '/services/' + service);
  if (!item) notFound();
  return <ServiceDetail path={item.href} />;
}
