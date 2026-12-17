import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('landing-page-development');

export default function LandingPageDevelopmentPage() {
  return <WebsiteServiceLanding slug="landing-page-development" />;
}
