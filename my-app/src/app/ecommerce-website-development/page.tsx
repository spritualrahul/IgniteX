import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('ecommerce-website-development');

export default function EcommerceWebsiteDevelopmentPage() {
  return <WebsiteServiceLanding slug="ecommerce-website-development" />;
}
