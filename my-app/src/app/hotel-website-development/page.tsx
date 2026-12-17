import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('hotel-website-development');

export default function HotelWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="hotel-website-development" />;
}
