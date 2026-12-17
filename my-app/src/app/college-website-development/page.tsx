import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('college-website-development');

export default function CollegeWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="college-website-development" />;
}
