import WebsiteServiceLanding, { buildWebsiteServiceMetadata } from '@/components/WebsiteServiceLanding';

export const metadata = buildWebsiteServiceMetadata('salesforce-development');

export default function SalesforceDevelopmentPage() {
  return <WebsiteServiceLanding slug="salesforce-development" />;
}
