import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('gym-website-development');

export default function GymWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="gym-website-development" />;
}
