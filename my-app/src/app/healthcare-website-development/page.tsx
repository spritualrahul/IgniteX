import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('healthcare-website-development');

export default function HealthcareWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="healthcare-website-development" />;
}
