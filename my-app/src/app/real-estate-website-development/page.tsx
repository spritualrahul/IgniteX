import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('real-estate-website-development');

export default function RealEstateWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="real-estate-website-development" />;
}
