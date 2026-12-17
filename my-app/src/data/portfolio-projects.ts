export interface VerifiedCaseStudy {
  id: string;
  title: string;
  clientOrDomain: string;
  industry: string;
  market: string;
  url: string;
  image: string;
  alt: string;
  problem: string;
  solution: string;
  features: string[];
  technologies: string[];
  scopeNote: string;
  verifiedQuote?: {
    text: string;
    author: string;
    role: string;
  };
  categories: string[];
}

export const VERIFIED_CASE_STUDIES: VerifiedCaseStudy[] = [
  {
    id: 'kalam-study-hall',
    title: 'Kalam Study Hall',
    clientOrDomain: 'kalamstudyhall.com',
    industry: 'Education & Coaching Institute',
    market: 'Jamshedpur, India',
    url: 'https://www.kalamstudyhall.com',
    image: '/kalam.webp',
    alt: 'Kalam Study Hall educational website developed by IgniteX',
    problem:
      'Parents and students needed a clear, mobile-accessible way to explore available courses, workshop schedules, and submit admission enquiries online.',
    solution:
      'Built a fast, structured educational website featuring course categorization, workshop timelines, and direct enquiry pathways optimized for mobile devices.',
    features: [
      'Course catalogue with interactive category filters',
      'Workshop and academic schedule overview',
      'Responsive mobile-first layout for parents and students',
      'Clear admissions and consultation enquiry calls to action',
    ],
    technologies: ['Next.js', 'TypeScript', 'Tailwind CSS'],
    scopeNote: 'Live production website verified at kalamstudyhall.com.',
    verifiedQuote: {
      text: 'IgniteX built a stunning, modern website for Kalam Study Hall that perfectly captures our educational vision. The responsive design and smooth user experience have significantly boosted our online enrollments.',
      author: 'Dhivya Mohan',
      role: 'Founder, Kalam Study Hall',
    },
    categories: ['school-website-development', 'college-website-development', 'website-development', 'business-website-development'],
  },
  {
    id: 'ches-chennai',
    title: 'CHES Chennai',
    clientOrDomain: 'cheschennai.com',
    industry: 'Healthcare Education & Non-Profit Organization',
    market: 'Chennai, India',
    url: 'https://www.cheschennai.com',
    image: '/images/projects/ches-chennai.webp',
    alt: 'CHES Chennai community health organization website by IgniteX',
    problem:
      'Community Health Education Society needed a trustworthy, dignified digital presence to explain public health programmes, impact stories, and supporter pathways.',
    solution:
      'Delivered an accessible organizational website showcasing programmes, community projects, media galleries, and structured contact and supporter workflows.',
    features: [
      'Programme and initiative showcase architecture',
      'Accessible typography and high-contrast navigation',
      'Project gallery and community impact documentation',
      'Supporter and enquiry pathways',
    ],
    technologies: ['Next.js', 'Tailwind CSS', 'Responsive UI'],
    scopeNote: 'Live production website verified at cheschennai.com.',
    verifiedQuote: {
      text: 'IgniteX understood the heart of our NGO and built a website that presents our work with dignity and clarity. The new design helps visitors understand our mission, explore our projects, and support the children and communities we serve.',
      author: 'Dr. P. Manorama',
      role: 'Founder & Director, CHES',
    },
    categories: ['healthcare-website-development', 'corporate-website-development', 'website-development'],
  },
  {
    id: 'bacchus-restaurant',
    title: 'Bacchus Restaurant',
    clientOrDomain: 'bacchusrestaurant.ie',
    industry: 'Hospitality & Fine Dining',
    market: 'Ireland (International)',
    url: 'https://www.bacchusrestaurant.ie',
    image: '/images/projects/bacchus.webp',
    alt: 'Bacchus Restaurant dining website designed and built by IgniteX',
    problem:
      'A Mediterranean restaurant needed an inviting digital showcase that communicates dining atmosphere while making menu browsing and table reservations effortless.',
    solution:
      'Created a visually cohesive restaurant website featuring structured food and wine menus, atmosphere photography, and direct table booking journeys.',
    features: [
      'Structured food and wine menu presentation',
      'Table reservation and booking pathways',
      'Location, opening hours, and gallery showcase',
      'Mobile-friendly dining navigation',
    ],
    technologies: ['React', 'Next.js', 'Tailwind CSS', 'Framer Motion'],
    scopeNote: 'Live international restaurant website verified at bacchusrestaurant.ie.',
    categories: ['restaurant-website-development', 'hotel-website-development', 'website-development'],
  },
  {
    id: 'stillwater-advisory',
    title: 'Stillwater Advisory',
    clientOrDomain: 'stillwater-advisory.eu',
    industry: 'Hospitality Consulting & Corporate Advisory',
    market: 'Europe (International)',
    url: 'https://stillwater-advisory.eu',
    image: '/images/projects/stillwater.webp',
    alt: 'Stillwater Advisory corporate hospitality consulting website by IgniteX',
    problem:
      'A European hospitality consulting firm required a minimal, executive-grade website to showcase sanctuary hospitality projects with editorial clarity.',
    solution:
      'Engineered an editorial corporate showcase with structured portfolio grids, clean visual hierarchy, and smooth cross-device browsing.',
    features: [
      'Editorial portfolio and sanctuary project showcase',
      'Custom responsive layout grid systems',
      'Minimalist corporate typography and brand presentation',
      'Direct executive enquiry access',
    ],
    technologies: ['Next.js', 'Tailwind CSS', 'Framer Motion'],
    scopeNote: 'Live international corporate website verified at stillwater-advisory.eu.',
    categories: ['corporate-website-development', 'hotel-website-development', 'business-website-development', 'website-development'],
  },
  {
    id: 'ons-clothing',
    title: 'ONS Clothing',
    clientOrDomain: 'onsclothing.com',
    industry: 'Apparel & Fashion E-commerce',
    market: 'International Retail',
    url: 'https://onsclothing.com',
    image: '/images/projects/onsclothing.webp',
    alt: 'ONS Clothing fashion e-commerce website built by IgniteX',
    problem:
      'A clothing brand needed a clean, fast online storefront capable of displaying seasonal collections, product variants, and streamlined checkout flows.',
    solution:
      'Built an interactive e-commerce storefront featuring curated collection grids, product category filtering, and seamless checkout integration.',
    features: [
      'Curated collection and apparel catalogue grids',
      'Interactive category and product filtering',
      'Product detail views and shopping cart flow',
      'Responsive mobile shopping experience',
    ],
    technologies: ['Next.js', 'Headless E-commerce', 'Tailwind CSS'],
    scopeNote: 'Live e-commerce storefront verified at onsclothing.com.',
    categories: ['ecommerce-website-development', 'landing-page-development', 'website-development'],
  },
  {
    id: 'edutrack-platform',
    title: 'EduTrack Management System',
    clientOrDomain: 'edutrack-eight-nu.vercel.app',
    industry: 'EdTech & School Management SaaS',
    market: 'Education Technology',
    url: 'https://edutrack-eight-nu.vercel.app',
    image: '/edutrack.webp',
    alt: 'EduTrack web application and school portal developed by IgniteX',
    problem:
      'Educational institutions needed a unified digital platform to manage administrative operations, attendance/notices, and parent-teacher workflows.',
    solution:
      'Built an IgniteX full-stack web application featuring real-time updates, relational PostgreSQL data modeling, and role-based workflows.',
    features: [
      'Role-based administrative, teacher, and parent views',
      'Structured academic and administrative workflows',
      'Real-time updates via Socket architecture',
      'PostgreSQL-backed application reliability',
    ],
    technologies: ['Next.js', 'FastAPI', 'PostgreSQL', 'Socket.io'],
    scopeNote: 'Internal IgniteX EdTech web application verified at edutrack-eight-nu.vercel.app.',
    categories: ['web-application-development', 'school-website-development', 'college-website-development', 'university-website-development'],
  },
];

export function getCaseStudiesForService(slug: string, limit = 3): VerifiedCaseStudy[] {
  const matched = VERIFIED_CASE_STUDIES.filter((p) => p.categories.includes(slug));
  if (matched.length >= 2) return matched.slice(0, limit);
  const rest = VERIFIED_CASE_STUDIES.filter((p) => !matched.includes(p));
  return [...matched, ...rest].slice(0, limit);
}
