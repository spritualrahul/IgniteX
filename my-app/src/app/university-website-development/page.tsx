import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('university-website-development');

export default function UniversityWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="university-website-development" />;
}
