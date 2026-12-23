import { meta } from '@/components/studio/Editorial';
import ServiceDetail from '@/components/studio/ServiceDetail';
export const metadata = meta(
  '/services/seo-services',
  'SEO Services in Jamshedpur & India',
  'Compare local, technical and on-page SEO services, Search Console reporting and one-time audits from IgniteX Solution.',
);
export default function Page() {
  return <ServiceDetail path="/services/seo-services" />;
}
