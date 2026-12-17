import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('corporate-website-development');

export default function CorporateWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="corporate-website-development" />;
}
