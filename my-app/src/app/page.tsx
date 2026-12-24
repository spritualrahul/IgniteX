import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Hero from '@/components/studio/Hero';
import { Reviews } from '@/components/studio/Interactive';
import { SectionTitle, meta, Faq } from '@/components/studio/Editorial';
import { VERIFIED_CASE_STUDIES as projects } from '@/data/portfolio-projects';
import { getAllPosts } from '@/lib/blog';
import { ArticleList } from '@/components/BlogListClient';
import { Brands, Portfolio } from '@/components/studio/Gallery';
import Capabilities from '@/components/studio/Capabilities';
import Workspace from '@/components/studio/Workspace';
import StudioProcess from '@/components/studio/StudioProcess';
import FocusPhrase from '@/components/studio/FocusPhrase';
import './landing.css';
export const metadata = meta(
  '/',
  'Website Development & Digital Marketing Agency in Jamshedpur',
  'IgniteX Solution designs websites, builds business software and manages SEO and digital marketing in Jamshedpur, Jharkhand, across India and overseas.',
);
export default function Home() {
  const featured = [
    'ons-clothing',
    'nivas-by-mb-furnishing',
    'stillwater-advisory',
    'bharat-cfd-solution',
    'ches-chennai',
    'kalam-study-hall',
    'bacchus-restaurant',
  ].map((slug) => {
    const { title, id, alt, image, clientOrDomain, industry } = projects.find((p) => p.id === slug)!;
    return { title, id, alt, image, clientOrDomain, industry };
  });
  const [store, nivas, stillwater, bharat, ches, kalam, bacchus] = featured;
  const posts = getAllPosts();
  const picks = [
    'business-website-vs-landing-page',
    'build-brand-online-india',
    'social-media-marketing-strategy-jamshedpur',
  ].map((slug, i) => ({
    ...posts.find((post) => post.slug === slug)!,
    coverImage: '/studio/' + ['sketch', 'print', 'camera'][i] + '.webp',
    coverAlt: '',
  }));
  return (
    <main className="landing">
      <Hero slides={[store, nivas, stillwater, bharat]} />
      <Brands />
      <section className="ix-intro">
        <div className="wrap space split who">
          <h2 className="label">
            <i /> Who we are
          </h2>
          <div>
            <p className="statement">
              {[
                'We’re a digital agency in Jamshedpur, India. We design',
                'websites',
                'that help people find you and build',
                'software',
                'that makes their next step easier.',
              ].map((phrase, index) =>
                phrase.split(' ').map((word, i) => (
                  <span key={index + '-' + i} data-accent={index % 2 === 1}>
                    {word}{' '}
                  </span>
                )),
              )}
            </p>
            <Link className="line" href="/about">
              About IgniteX <ArrowUpRight />
            </Link>
          </div>
        </div>
      </section>
      <section className="wrap space ix-work">
        <SectionTitle href="/work" label="View all work">
          Selected <em>work.</em>
        </SectionTitle>
        <Portfolio items={[nivas, bharat, ches, kalam, bacchus, store, stillwater]} />
      </section>
      <section className="wrap space rule">
        <SectionTitle href="/services" label="All services">
          What we <em>do.</em>
        </SectionTitle>
        <Capabilities />
      </section>
      <Workspace />
      <StudioProcess />
      <Reviews />
      <FocusPhrase sentence="Clarity that turns visitors into customers." />
      <section className="wrap space">
        <SectionTitle href="/blog" label="All articles">
          Studio <em>insights.</em>
        </SectionTitle>
        <ArticleList posts={picks} />
      </section>
      <div className="wrap">
        <Faq
          items={[
            {
              question: 'Can we work together remotely?',
              answer:
                'Yes. Our team is based in Jamshedpur, Jharkhand. We work with clients across India and overseas through video calls and shared previews.',
            },
            {
              question: 'What should I send for a quote?',
              answer:
                'Tell us what you sell, who the project is for and what visitors should be able to do. A budget, deadline and example sites help us narrow the scope.',
            },
            {
              question: 'Can you help after launch?',
              answer:
                'Yes. You can choose hosting and maintenance separately, or ask for help with SEO, social media or advertising.',
            },
          ]}
        />
      </div>
      <section className="ix-flight">
        <Image fill src="/studio/flight.webp" sizes="100vw" alt="" />
        <div className="wrap">
          <h2 className="display">
            Have a project
            <br />
            <em>in mind?</em>
          </h2>
          <div className="actions">
            <Link href="/contact" className="action light">
              Start a project <ArrowUpRight />
            </Link>
            <Link href="/pricing" className="line">
              Explore pricing <ArrowUpRight />
            </Link>
          </div>
          <div className="ix-contact">
            <a href="https://wa.me/918935860306">WhatsApp</a>
            <Link href="/contact?tab=meeting">Schedule a call</Link>
            <a href="mailto:contact@ignitexsolution.com">Email us</a>
          </div>
        </div>
      </section>
    </main>
  );
}
