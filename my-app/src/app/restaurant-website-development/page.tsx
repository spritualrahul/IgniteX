import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('restaurant-website-development');

export default function RestaurantWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="restaurant-website-development" />;
}
