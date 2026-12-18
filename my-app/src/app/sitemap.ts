import { MetadataRoute } from 'next';
import { getAllPosts } from '@/lib/blog';
import { WEBSITE_SERVICES } from '@/data/website-services';
import { VERIFIED_CASE_STUDIES } from '@/data/portfolio-projects';

const baseUrl = 'https://www.ignitexsolution.com';

const corePages = [
  { path: '', priority: 1.0, changeFreq: 'daily' as const },
  { path: '/about', priority: 0.9, changeFreq: 'weekly' as const },
  { path: '/services', priority: 0.9, changeFreq: 'weekly' as const },
  { path: '/work', priority: 0.9, changeFreq: 'weekly' as const },
  { path: '/industries', priority: 0.85, changeFreq: 'weekly' as const },
  { path: '/blog', priority: 0.8, changeFreq: 'weekly' as const },
  { path: '/careers', priority: 0.75, changeFreq: 'weekly' as const },
  { path: '/contact', priority: 0.85, changeFreq: 'monthly' as const },
  { path: '/team', priority: 0.7, changeFreq: 'monthly' as const },
];

const legacySupportingServicePages = [
  { path: '/services/web-development', priority: 0.85, changeFreq: 'weekly' as const },
  { path: '/services/seo-services', priority: 0.8, changeFreq: 'weekly' as const },
  { path: '/services/digital-marketing', priority: 0.8, changeFreq: 'weekly' as const },
  { path: '/services/social-media-management', priority: 0.8, changeFreq: 'weekly' as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const currentDate = new Date().toISOString();

  const coreRoutes = corePages.map(({ path, priority, changeFreq }) => ({
    url: `${baseUrl}${path}`,
    lastModified: currentDate,
    changeFrequency: changeFreq,
    priority,
  }));

  const websiteServiceRoutes = WEBSITE_SERVICES.map((srv) => ({
    url: `${baseUrl}/${srv.slug}`,
    lastModified: currentDate,
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  const caseStudyRoutes = VERIFIED_CASE_STUDIES.map((study) => ({
    url: `${baseUrl}/work/${study.id}`,
    lastModified: currentDate,
    changeFrequency: 'monthly' as const,
    priority: 0.85,
  }));

  const supportingRoutes = legacySupportingServicePages.map(({ path, priority, changeFreq }) => ({
    url: `${baseUrl}${path}`,
    lastModified: currentDate,
    changeFrequency: changeFreq,
    priority,
  }));

  const blogPosts = getAllPosts().map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt || post.date).toISOString(),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  return [
    ...coreRoutes,
    ...websiteServiceRoutes,
    ...caseStudyRoutes,
    ...supportingRoutes,
    ...blogPosts,
  ];
}
