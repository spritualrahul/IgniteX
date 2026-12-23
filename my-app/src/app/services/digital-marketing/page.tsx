import { meta } from '@/components/studio/Editorial';
import ServiceDetail from '@/components/studio/ServiceDetail';
export const metadata = meta(
  '/services/digital-marketing',
  'Digital Marketing Agency in Jamshedpur',
  'Google and Meta advertising, campaign optimisation and conversion tracking for businesses across Jharkhand and India.',
);
export default function Page() {
  return <ServiceDetail path="/services/digital-marketing" />;
}
