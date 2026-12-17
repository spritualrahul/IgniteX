import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('website-development');

export default function WebsiteDevelopmentSeoPage() {
  return <WebsiteServiceLanding slug="website-development" />;
}
