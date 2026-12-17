import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('school-website-development');

export default function SchoolWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="school-website-development" />;
}
