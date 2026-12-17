import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('business-website-development');

export default function BusinessWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="business-website-development" />;
}
