interface JsonLdProps {
  data: Record<string, unknown>;
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          '@context': 'https://schema.org',
          ...data,
        }),
      }}
    />
  );
}

export function OrganizationSchema() {
  return (
    <JsonLd
      data={{
        '@type': 'Organization',
        '@id': 'https://www.ignitexsolution.com/#organization',
        name: 'IgniteX',
        alternateName: 'IgniteX Solutions',
        url: 'https://www.ignitexsolution.com',
        logo: 'https://www.ignitexsolution.com/icons/icon-512x512.png',
        description:
          'International website development, technical SEO, and Salesforce CRM solutions agency building custom websites, landing pages, e-commerce stores, and web applications for organizations worldwide.',
        foundingDate: '2022',
        knowsAbout: [
          'Custom Website Development',
          'Next.js & React Web Applications',
          'E-commerce Website Development',
          'Technical SEO & Local Search Optimization',
          'Salesforce Development & CRM Integration',
          'Landing Page Design',
        ],
        sameAs: [
          'https://www.instagram.com/ignitex_solutions',
          'https://www.linkedin.com/in/ignitex-solution-89324b389',
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+91-8935860306',
          contactType: 'customer service',
          email: 'contact@ignitexsolution.com',
          areaServed: ['Worldwide', 'IN', 'US', 'GB', 'AE', 'CA', 'AU', 'SG'],
          availableLanguage: ['English', 'Hindi'],
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Jamshedpur',
          addressRegion: 'Jharkhand',
          addressCountry: 'IN',
        },
      }}
    />
  );
}

export function WebSiteSchema() {
  return (
    <JsonLd
      data={{
        '@type': 'WebSite',
        name: 'IgniteX — Website Development, E-commerce & Landing Page Agency',
        url: 'https://www.ignitexsolution.com',
      }}
    />
  );
}

export function LocalBusinessSchema() {
  return (
    <JsonLd
      data={{
        '@type': 'ProfessionalService',
        '@id': 'https://www.ignitexsolution.com/#localbusiness',
        name: 'IgniteX',
        image: 'https://www.ignitexsolution.com/icons/icon-512x512.png',
        description:
          'Website development, technical SEO, and Salesforce CRM agency headquartered in Jamshedpur, Jharkhand, serving clients in Ranchi, Dhanbad, Chaibasa, Seraikela, across India, and internationally.',
        url: 'https://www.ignitexsolution.com',
        telephone: '+91-8935860306',
        email: 'contact@ignitexsolution.com',
        areaServed: [
          { '@type': 'City', name: 'Jamshedpur' },
          { '@type': 'City', name: 'Ranchi' },
          { '@type': 'City', name: 'Dhanbad' },
          { '@type': 'City', name: 'Chaibasa' },
          { '@type': 'City', name: 'Seraikela' },
          { '@type': 'State', name: 'Jharkhand' },
          { '@type': 'Country', name: 'India' },
          { '@type': 'Country', name: 'United States' },
          { '@type': 'Country', name: 'United Kingdom' },
          { '@type': 'Country', name: 'United Arab Emirates' },
          { '@type': 'Country', name: 'Canada' },
          { '@type': 'Country', name: 'Australia' },
          { '@type': 'Country', name: 'Singapore' },
          { '@type': 'Country', name: 'Ireland' },
        ],
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Jamshedpur',
          addressRegion: 'Jharkhand',
          postalCode: '831001',
          addressCountry: 'IN',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 22.8046,
          longitude: 86.2029,
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            opens: '09:00',
            closes: '18:00',
          },
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: 'Saturday',
            opens: '10:00',
            closes: '16:00',
          },
        ],
        priceRange: '$$',
        sameAs: [
          'https://www.ignitexsolution.com/#organization',
          'https://www.instagram.com/ignitex_solutions',
          'https://www.linkedin.com/in/ignitex-solution-89324b389',
        ],
      }}
    />
  );
}

export function BreadcrumbListSchema({ items }: { items: Array<{ name: string; url: string }> }) {
  return (
    <JsonLd
      data={{
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          item: item.url,
        })),
      }}
    />
  );
}

export function ServiceSchema({ 
  name, 
  description, 
  url 
}: { 
  name: string; 
  description: string; 
  url: string;
}) {
  return (
    <JsonLd
      data={{
        '@type': 'Service',
        serviceType: name,
        provider: {
          '@type': 'Organization',
          name: 'IgniteX',
          url: 'https://www.ignitexsolution.com',
        },
        areaServed: ['Worldwide', 'India', 'United States', 'United Kingdom', 'United Arab Emirates', 'Canada', 'Australia', 'Singapore'],
        description,
        url,
        offers: {
          '@type': 'Offer',
          availability: 'https://schema.org/InStock',
          priceRange: '$$',
        },
      }}
    />
  );
}

export function ArticleSchema({
  headline,
  description,
  url,
  datePublished,
  dateModified,
  authorName,
  imageUrl,
  keywords,
}: {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  authorName: string;
  imageUrl?: string;
  keywords?: string[];
}) {
  return (
    <JsonLd
      data={{
        '@type': 'Article',
        headline,
        description,
        url,
        datePublished,
        dateModified: dateModified || datePublished,
        author: {
          '@type': authorName === 'IgniteX Team' || authorName === 'IgniteX' ? 'Organization' : 'Person',
          name: authorName,
        },
        publisher: {
          '@type': 'Organization',
          name: 'IgniteX Solutions',
          url: 'https://www.ignitexsolution.com',
          logo: {
            '@type': 'ImageObject',
            url: 'https://www.ignitexsolution.com/logo.webp',
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': url,
        },
        ...(imageUrl ? { image: imageUrl } : {}),
        ...(keywords?.length ? { keywords: keywords.join(', ') } : {}),
      }}
    />
  );
}

export function PersonSchema({
  name,
  jobTitle,
  url,
}: {
  name: string;
  jobTitle: string;
  url?: string;
}) {
  return (
    <JsonLd
      data={{
        '@type': 'Person',
        name,
        jobTitle,
        worksFor: {
          '@type': 'Organization',
          name: 'IgniteX Solutions',
          url: 'https://www.ignitexsolution.com',
        },
        ...(url ? { url } : {}),
      }}
    />
  );
}

export function FAQSchema({ faqs }: { faqs: Array<{ question: string; answer: string }> }) {
  return (
    <JsonLd
      data={{
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      }}
    />
  );
}

export function AggregateRatingSchema({ 
  ratingValue, 
  reviewCount,
  bestRating = 5,
  worstRating = 1
}: { 
  ratingValue: number; 
  reviewCount: number;
  bestRating?: number;
  worstRating?: number;
}) {
  return (
    <JsonLd
      data={{
        '@type': 'Organization',
        name: 'IgniteX',
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue,
          reviewCount,
          bestRating,
          worstRating,
        },
      }}
    />
  );
}

export function ReviewSchema({ 
  reviews 
}: { 
  reviews: Array<{
    author: string;
    datePublished: string;
    reviewBody: string;
    ratingValue: number;
  }> 
}) {
  return (
    <JsonLd
      data={{
        '@type': 'Organization',
        '@id': 'https://www.ignitexsolution.com/#organization',
        name: 'IgniteX',
        url: 'https://www.ignitexsolution.com',
        review: reviews.map((review) => ({
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: review.author,
          },
          datePublished: review.datePublished,
          reviewBody: review.reviewBody,
          reviewRating: {
            '@type': 'Rating',
            ratingValue: review.ratingValue,
            bestRating: 5,
            worstRating: 1,
          },
        })),
      }}
    />
  );
}
