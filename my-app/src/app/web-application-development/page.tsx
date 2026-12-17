import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('web-application-development');

export default function WebApplicationDevelopmentPage() {
  return <WebsiteServiceLanding slug="web-application-development" />;
}
