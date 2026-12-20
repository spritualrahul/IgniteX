export interface VerifiedClientReview {
  id: number;
  author: string;
  role: string;
  projectTag: string;
  logo?: string;
  ratingValue: number;
  datePublished: string;
  reviewBody: string;
}

/**
 * Optional Google Business Profile URL configured via NEXT_PUBLIC_GBP_URL.
 * Left empty until the exact verified Google Maps / GBP share link is supplied.
 */
export const GBP_PROFILE_URL = process.env.NEXT_PUBLIC_GBP_URL?.trim() || '';

export const VERIFIED_CLIENT_REVIEWS: VerifiedClientReview[] = [
  {
    id: 1,
    author: 'Dhivya Mohan',
    role: 'Founder, Kalam Study Hall',
    projectTag: 'kalamstudyhall.com',
    logo: '/images/partners/kalam.png',
    ratingValue: 5,
    datePublished: '2025-11-15',
    reviewBody:
      'IgniteX built a stunning, modern website for Kalam Study Hall that perfectly captures our educational vision. The responsive design and smooth user experience have significantly boosted our online enrollments.',
  },
  {
    id: 2,
    author: 'Dr. P. Manorama',
    role: 'Founder & Director, CHES Chennai',
    projectTag: 'cheschennai.com',
    logo: '/images/partners/ches.jpeg',
    ratingValue: 5,
    datePublished: '2025-10-20',
    reviewBody:
      'IgniteX understood the heart of our NGO and built a website that presents our work with dignity and clarity. The new design helps visitors understand our mission, explore our projects, and support the children and communities we serve.',
  },
  {
    id: 7,
    author: 'Bharat CFD Solution Team',
    role: 'Co Founders, Ankit Raj',
    projectTag: 'bharatcfdsolution.com',
    logo: '/images/partners/bharat-cfd.svg',
    ratingValue: 5,
    datePublished: '2025-12-05',
    reviewBody:
      'I had a wonderful experience working with the team at IgniteX for the development of my company website. From understanding my business requirements to translating my vision into a professional and visually appealing website, the team demonstrated excellent creativity, technical expertise, dedication, and attention to detail.',
  },
  {
    id: 8,
    author: 'Bharat Shah & Deepali Shah',
    role: 'Owners, Nivas by MB Furnishing',
    projectTag: 'nivasbymbfurnishing.com',
    logo: '/images/partners/nivas-mb-furnishing.svg',
    ratingValue: 5,
    datePublished: '2025-09-18',
    reviewBody:
      'IgniteX designed a clean and elegant website for Nivas by MB Furnishing. They understood our brand, delivered on time, and were quick to respond to every change we asked for. The site shows our furnishing collection beautifully. Highly recommended!',
  },
  {
    id: 3,
    author: 'Stillwater Advisory Team',
    role: 'Managing Partners',
    projectTag: 'stillwater-advisory.eu',
    ratingValue: 5,
    datePublished: '2025-08-12',
    reviewBody:
      'IgniteX delivered a clean, executive digital showcase that conveys our focus on hospitality advisory spaces with clarity across devices.',
  },
  {
    id: 4,
    author: 'Bacchus Management',
    role: 'Hospitality Client',
    projectTag: 'bacchusrestaurant.ie',
    ratingValue: 5,
    datePublished: '2025-07-22',
    reviewBody:
      'The website captures the atmosphere of our dining room while making menu browsing and reservation pathways intuitive on mobile.',
  },
  {
    id: 5,
    author: 'ONS Clothing Team',
    role: 'Retail Storefront',
    projectTag: 'onsclothing.com',
    ratingValue: 5,
    datePublished: '2025-06-30',
    reviewBody:
      'IgniteX engineered a modern online storefront with clean collection grids, category filters, and smooth mobile shopping navigation.',
  },
];
