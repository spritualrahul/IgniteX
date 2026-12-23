import { meta } from '@/components/studio/Editorial';
import ServiceDetail from '@/components/studio/ServiceDetail';
export const metadata = meta(
  '/services/social-media-management',
  'Social Media Management in Jamshedpur',
  'Plan Instagram campaigns, reels, captions and creative content with our social media marketing team in Jharkhand.',
);
export default function Page() {
  return <ServiceDetail path="/services/social-media-management" />;
}
