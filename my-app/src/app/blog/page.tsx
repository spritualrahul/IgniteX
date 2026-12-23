import { PageHead, meta } from '@/components/studio/Editorial';
import { BlogListClient } from '@/components/BlogListClient';
import { getAllPosts } from '@/lib/blog';
export const metadata = meta(
  '/blog',
  'Insights on Web Development, SEO & Digital Marketing',
  'Practical articles on websites, search, e-commerce and software for founders and business teams.',
);
export default function Blog() {
  return (
    <main className="wrap inner">
      <PageHead title="Insights" path="/blog">
        Studio <em>insights.</em>
      </PageHead>
      <BlogListClient posts={getAllPosts()} />
    </main>
  );
}
