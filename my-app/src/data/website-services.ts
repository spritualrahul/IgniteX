export interface IndustryStrategy {
  name: string;
  slug: string;
  customerProblem: string;
  websiteRequirements: string;
  conversionGoal: string;
  recommendedFeatures: string[];
  serviceHref: string;
}

export const TARGET_INDUSTRIES: IndustryStrategy[] = [
  {
    name: 'Schools',
    slug: 'schools',
    customerProblem: 'Parents struggle to evaluate school facilities, fee clarity, and admission timelines on outdated or unorganized portals.',
    websiteRequirements: 'Clear principal message, curriculum pages, admissions enquiry forms, announcements, and optional parent/fee workflows.',
    conversionGoal: 'Campus visit bookings & online admission enquiries.',
    recommendedFeatures: ['Admissions Enquiry Form', 'Curriculum & Facilities', 'Notices & Gallery', 'Optional Parent Portal'],
    serviceHref: '/school-website-development',
  },
  {
    name: 'Colleges',
    slug: 'colleges',
    customerProblem: 'Prospective students leave when course eligibility, department details, and placement information are buried in broken PDFs.',
    websiteRequirements: 'Structured department and programme pages, faculty directories, application guides, and notices.',
    conversionGoal: 'Programme applications & prospectus downloads.',
    recommendedFeatures: ['Department & Programme Hub', 'Faculty Profiles', 'Placement & Campus Info', 'Admissions Portal'],
    serviceHref: '/college-website-development',
  },
  {
    name: 'Universities',
    slug: 'universities',
    customerProblem: 'Large multi-faculty institutions face fragmented sub-sites, poor searchability, and slow mobile navigation across international applicants.',
    websiteRequirements: 'Scalable academic taxonomy, research centres, global admissions guidance, accessibility compliance, and multi-department routing.',
    conversionGoal: 'Domestic & international student applications.',
    recommendedFeatures: ['Multi-Faculty Architecture', 'Research & Placement Showcase', 'Events & Notices', 'Student Portal'],
    serviceHref: '/university-website-development',
  },
  {
    name: 'Coaching Institutes',
    slug: 'coaching-institutes',
    customerProblem: 'Competing purely on social posts without dedicated batch landing pages wastes ad spend and loses parent trust.',
    websiteRequirements: 'Course-wise landing pages, batch schedules, faculty credentials, demo class booking, and WhatsApp enquiry buttons.',
    conversionGoal: 'Demo session bookings & batch enquiries.',
    recommendedFeatures: ['Course Pages', 'Faculty Credentials', 'Batch Timing Tables', 'WhatsApp & Form Capture'],
    serviceHref: '/landing-page-development',
  },
  {
    name: 'Restaurants & Cafes',
    slug: 'restaurants',
    customerProblem: 'Guests bounce when they can only find blurry menu PDFs, wrong hours, or no direct way to reserve a table or order.',
    websiteRequirements: 'Mobile-friendly digital food menu, categories, table booking, opening hours, location map, and direct ordering links.',
    conversionGoal: 'Table reservations & direct commission-free orders.',
    recommendedFeatures: ['Digital Food Menu', 'Table Reservation', 'Ordering Integration', 'Location & Hours'],
    serviceHref: '/restaurant-website-development',
  },
  {
    name: 'Gyms & Fitness Centres',
    slug: 'gyms',
    customerProblem: 'Prospects hesitate to join when membership tiers, class timings, and trainer expertise are hidden behind uninformative pages.',
    websiteRequirements: 'Membership plan comparisons, trainer profiles, class schedules, and trial pass booking forms.',
    conversionGoal: 'Free trial bookings & membership enquiries.',
    recommendedFeatures: ['Membership Plans', 'Trainer Profiles', 'Class Schedules', 'Trial Booking Form'],
    serviceHref: '/gym-website-development',
  },
  {
    name: 'Hospitals & Clinics',
    slug: 'healthcare',
    customerProblem: 'Patients need immediate clarity on departments, doctor availability, accessibility, and trustworthy appointment booking.',
    websiteRequirements: 'WCAG-aware navigation, department/specialty guides, doctor directories, fast mobile loading, and appointment requests.',
    conversionGoal: 'Patient appointment bookings & specialist enquiries.',
    recommendedFeatures: ['Department & Specialty Pages', 'Doctor Profiles', 'Appointment Request Flow', 'Location & Emergency Info'],
    serviceHref: '/healthcare-website-development',
  },
  {
    name: 'Real Estate Companies',
    slug: 'real-estate',
    customerProblem: 'High-value property buyers disengage when floor plans, amenities, RERA/location details, and site-visit booking are clunky on mobile.',
    websiteRequirements: 'Property listing filters, high-res project showcases, downloadable brochures, map context, and instant site-visit capture.',
    conversionGoal: 'Site visit bookings & qualified buyer callbacks.',
    recommendedFeatures: ['Property Filters', 'Project Detail Pages', 'Brochure & Floor Plans', 'Site Visit Capture'],
    serviceHref: '/real-estate-website-development',
  },
  {
    name: 'Hotels & Resorts',
    slug: 'hotels',
    customerProblem: 'Third-party OTAs take steep commissions when a hotel lacks an authentic, fast direct-booking website.',
    websiteRequirements: 'Immersive room photography, amenity breakdowns, seasonal packages, booking engine integration, and local attractions.',
    conversionGoal: 'Direct room bookings & event/banquet enquiries.',
    recommendedFeatures: ['Room & Suite Showcase', 'Booking Engine Link', 'Gallery & Amenities', 'Direct Enquiry Flow'],
    serviceHref: '/hotel-website-development',
  },
  {
    name: 'Clothing & Fashion Brands',
    slug: 'fashion',
    customerProblem: 'Generic store templates flatten brand identity and cause mobile cart abandonment during collection drops.',
    websiteRequirements: 'Editorial lookbooks, fast size/colour filtering, smooth cart & checkout, payment integration, and order tracking.',
    conversionGoal: 'Direct online storefront purchases & repeat orders.',
    recommendedFeatures: ['Lookbook & Catalog', 'Variant Filters', 'Cart & Payment Gateway', 'Order Tracking'],
    serviceHref: '/ecommerce-website-development',
  },
  {
    name: 'Retail Businesses',
    slug: 'retail',
    customerProblem: 'Brick-and-mortar and wholesale stores lose multi-city demand without searchable online catalogues and inventory clarity.',
    websiteRequirements: 'Structured product catalogue, category filtering, coupon support, shipping setup, and simple store admin controls.',
    conversionGoal: 'Online retail orders & wholesale enquiries.',
    recommendedFeatures: ['Product Categories', 'Shipping Configuration', 'Coupons & Discounts', 'Admin Dashboard'],
    serviceHref: '/ecommerce-website-development',
  },
  {
    name: 'Startups',
    slug: 'startups',
    customerProblem: 'Early-stage teams need crisp product positioning, custom web apps, and high-converting launch pages built fast without tech debt.',
    websiteRequirements: 'Focused value proposition, interactive product previews, scalable Next.js/SaaS architecture, and analytics tracking.',
    conversionGoal: 'Product signups, waitlist growth & investor/client demos.',
    recommendedFeatures: ['Launch Landing Pages', 'Custom Web App / MVP', 'Auth & Database Wiring', 'Analytics Tracking'],
    serviceHref: '/web-application-development',
  },
  {
    name: 'Consultants & Professional Services',
    slug: 'consultants',
    customerProblem: 'High-ticket advisory, legal, accounting, and B2B firms lose credibility with cluttered templates and vague service descriptions.',
    websiteRequirements: 'Authoritative positioning, structured practice areas, case study evidence, team bios, and streamlined discovery call booking.',
    conversionGoal: 'Qualified discovery calls & RFP/proposal requests.',
    recommendedFeatures: ['Authority Architecture', 'Practice & Service Pages', 'Case Study Showcase', 'Consultation Scheduler'],
    serviceHref: '/corporate-website-development',
  },
  {
    name: 'Travel & Tourism Businesses',
    slug: 'travel',
    customerProblem: 'Travelers abandon slow itinerary sites that fail to show seasonal packages, transparent inclusions, and mobile booking clarity.',
    websiteRequirements: 'Destination/itinerary showcases, package filtering, visual storytelling, currency/enquiry clarity, and instant WhatsApp support.',
    conversionGoal: 'Custom itinerary requests & package bookings.',
    recommendedFeatures: ['Itinerary & Package Pages', 'Visual Destination Galleries', 'Custom Trip Enquiry', 'WhatsApp & Email Sync'],
    serviceHref: '/business-website-development',
  },
  {
    name: 'Local & International SMEs',
    slug: 'smes',
    customerProblem: 'Growing companies need a dependable digital headquarters that ranks in search and converts visitors from any country.',
    websiteRequirements: 'Clean brand storytelling, service pages, technical SEO, responsive layout, fast load speeds, and CRM-connected lead forms.',
    conversionGoal: 'Consistent inbound business enquiries worldwide.',
    recommendedFeatures: ['Custom Brand Design', 'Technical SEO Foundation', 'CRM Lead Capture', 'Analytics & Speed'],
    serviceHref: '/business-website-development',
  },
];

export interface WebsiteServiceConfig {
  slug: string;
  navTitle: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  h1: string;
  badge: string;
  intro: string;
  idealFor: string;
  problemsSolutions: Array<{ problem: string; solution: string }>;
  featuresTitle: string;
  featuresNote: string;
  features: Array<{ name: string; description: string }>;
  processSteps: Array<{ step: string; title: string; detail: string }>;
  technologies: string[];
  engineeringStandards: Array<{ title: string; detail: string }>;
  faqs: Array<{ question: string; answer: string }>;
  relatedServices: Array<{ slug: string; label: string }>;
  relatedBlogs: Array<{ slug: string; title: string }>;
}

const STANDARD_PROCESS = [
  {
    step: '01',
    title: 'Discovery, Goals & Information Architecture',
    detail: 'We map target audiences, international or regional search intent, required user journeys, and technical integrations before designing.',
  },
  {
    step: '02',
    title: 'Conversion-Focused UX & Interface Design',
    detail: 'Clean wireframes and bespoke visual layouts built for readability, trust, mobile usability, and friction-free enquiries.',
  },
  {
    step: '03',
    title: 'Full-Stack Engineering & CMS/CRM Wiring',
    detail: 'Clean TypeScript/Next.js or tailored CMS development with validated forms, CRM capture, payment/booking hooks, and security headers.',
  },
  {
    step: '04',
    title: 'Technical SEO, Performance & Launch QA',
    detail: 'Metadata, structured data, sitemap, robots verification, cross-browser responsiveness, and Core Web Vitals optimization before launch.',
  },
];

const STANDARD_ENGINEERING = [
  {
    title: 'Mobile-First Responsive Architecture',
    detail: 'Every layout adapts seamlessly across smartphones, tablets, laptops, and large monitors with readable typography and accessible tap targets.',
  },
  {
    title: 'Performance & Core Web Vitals',
    detail: 'Next-gen image formats (WebP/AVIF), minimal client JavaScript bloat, semantic HTML, and fast server/edge rendering.',
  },
  {
    title: 'WCAG Accessibility Foundations',
    detail: 'Proper heading hierarchy (single H1, structured H2/H3), descriptive alt text, keyboard navigation, and accessible color contrast.',
  },
  {
    title: 'Security & Clean Lead Handling',
    detail: 'Strict HTTPS, security headers, server-side form validation, spam protection, and DPDP/privacy consent notices.',
  },
];

export const WEBSITE_SERVICES: WebsiteServiceConfig[] = [
  {
    slug: 'website-development',
    navTitle: 'Website Development',
    seoTitle: 'Custom Website Development Services for Businesses Worldwide | IgniteX',
    metaDescription:
      'Custom website development for businesses, institutions, and brands worldwide. Fast, responsive, SEO-ready websites engineered by IgniteX.',
    keywords: [
      'website development company',
      'custom website development',
      'website design and development agency',
      'business website developers India global',
    ],
    h1: 'Custom Website Development Built for Trust, Speed & Measurable Growth',
    badge: 'Core Flagship Service',
    intro:
      'Your website is often the first place international buyers, enterprise partners, parents, or local customers evaluate your credibility. IgniteX builds custom websites engineered from the ground up for clarity, fast loading, search visibility, and lead conversion.',
    idealFor: 'Businesses, institutions, and growing brands in India and worldwide.',
    problemsSolutions: [
      {
        problem: 'Slow, bloated templates hurt search rankings and make visitors leave on mobile.',
        solution: 'Modern Next.js and clean semantic markup deliver rapid rendering and smooth mobile interaction.',
      },
      {
        problem: 'Visitors browse pages but struggle to understand your value or contact your team.',
        solution: 'Clear messaging hierarchy, trust evidence, and streamlined consultation/enquiry forms turn traffic into enquiries.',
      },
      {
        problem: 'Outdated agency sites break easily during updates and lack proper SEO foundations.',
        solution: 'Modular code architecture, structured JSON-LD schema, canonicals, and maintainable content workflows.',
      },
    ],
    featuresTitle: 'What Every IgniteX Website Project Can Include',
    featuresNote: 'Feature scope is tailored cleanly to each client requirement rather than forcing bloated extras.',
    features: [
      { name: 'Custom UI/UX & Brand System', description: 'Tailored design hierarchy built around your brand rather than generic cookie-cutter templates.' },
      { name: 'Technical SEO Architecture', description: 'Clean URLs, metadata, XML sitemap, robots controls, canonicals, and Schema.org markup.' },
      { name: 'CRM-Connected Lead Capture', description: 'Validated enquiry forms, WhatsApp routing, UTM attribution, and instant team alerts.' },
      { name: 'Analytics & Conversion Tracking', description: 'Google Analytics 4, Search Console readiness, and enquiry event tracking.' },
      { name: 'CMS & Content Flexibility', description: 'Structured blog publishing, portfolio updates, or headless CMS options where required.' },
      { name: 'Post-Launch Support', description: 'Documentation, performance monitoring, and ongoing maintenance options.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'PostgreSQL', 'Shopify / Headless CMS'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'How long does custom website development take?',
        answer: 'Most business and institutional websites launch in 3 to 6 weeks depending on page count, content readiness, and custom integrations.',
      },
      {
        question: 'Do you work with clients outside India as well as in India?',
        answer: 'Yes. From our engineering base in Jamshedpur, Jharkhand, we deliver websites for clients across India as well as international markets including Europe, the US, UK, UAE, Canada, Australia, and Singapore.',
      },
      {
        question: 'Will my website work properly on mobile phones?',
        answer: 'Yes. Every layout is designed and tested mobile-first so menus, text, forms, and checkout or booking flows work smoothly across screen sizes.',
      },
      {
        question: 'Do you include basic SEO setup at launch?',
        answer: 'Yes. Clean heading structure, unique meta titles and descriptions, canonical URLs, XML sitemaps, and Schema.org JSON-LD are built into every project.',
      },
    ],
    relatedServices: [
      { slug: 'business-website-development', label: 'Business Website Development' },
      { slug: 'ecommerce-website-development', label: 'E-commerce Website Development' },
      { slug: 'landing-page-development', label: 'Landing Page Development' },
      { slug: 'web-application-development', label: 'Web Application Development' },
    ],
    relatedBlogs: [
      { slug: 'how-to-choose-right-website-development-company', title: 'How to Choose the Right Website Development Company' },
      { slug: 'how-much-does-website-development-cost-2026', title: 'How Much Does Website Development Cost in 2026?' },
      { slug: 'custom-website-development-vs-wordpress', title: 'Custom Website Development vs WordPress' },
    ],
  },
  {
    slug: 'landing-page-development',
    navTitle: 'Landing Page Development',
    seoTitle: 'High-Converting Landing Page Development Services | IgniteX',
    metaDescription:
      'Custom landing page design and development built for Google Ads, Meta campaigns, product launches, and qualified lead generation.',
    keywords: ['landing page development', 'high converting landing page agency', 'lead generation landing page design'],
    h1: 'Landing Page Development Engineered for Paid Campaigns & Higher Conversion Rates',
    badge: 'Conversion Focused',
    intro:
      'Sending paid ad clicks or email traffic to a cluttered generic homepage wastes budget. We design focused, fast-loading landing pages engineered around a single commercial goal—generating qualified enquiries, demo bookings, or direct signups.',
    idealFor: 'Ad campaigns, SaaS launches, coaching batches, real estate launches, and B2B lead magnets.',
    problemsSolutions: [
      {
        problem: 'High bounce rates on Google Ads or Meta campaigns due to slow pages and vague headlines.',
        solution: 'Message-matched hero copy, instant load performance, and clear above-the-fold CTAs.',
      },
      {
        problem: 'No attribution on which campaign or keyword actually generated each lead.',
        solution: 'Built-in UTM tracking, GA4/pixel conversion events, and structured CRM form capture.',
      },
    ],
    featuresTitle: 'Landing Page Conversion Capabilities',
    featuresNote: 'Tailored to each campaign funnel and audience segment.',
    features: [
      { name: 'Message-Matched Hero & Proof', description: 'Immediate clarity on offer, audience fit, and genuine social proof.' },
      { name: 'Friction-Free Lead Forms', description: 'Short, validated multi-step or single-view enquiry and consultation forms.' },
      { name: 'Speed & Ad Quality Score Optimization', description: 'Lightweight rendering engineered to protect ad relevance and mobile speed.' },
      { name: 'Full UTM & Event Attribution', description: 'Automatic capture of campaign, source, medium, and landing URL.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'GA4', 'Meta Pixel'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'When should a business choose a landing page instead of a full website?',
        answer: 'Choose a dedicated landing page when running paid search/social ads, launching a specific service or cohort, or testing a new market offer.',
      },
      {
        question: 'Can landing pages connect directly to our CRM or WhatsApp?',
        answer: 'Yes. Forms can route leads directly into GrowthOS/CRM pipelines, email notifications, and optional WhatsApp follow-up links.',
      },
    ],
    relatedServices: [
      { slug: 'website-development', label: 'Custom Website Development' },
      { slug: 'business-website-development', label: 'Business Website Development' },
      { slug: 'real-estate-website-development', label: 'Real Estate Websites' },
    ],
    relatedBlogs: [
      { slug: 'business-website-vs-landing-page', title: 'Business Website vs Landing Page: What Do You Need?' },
      { slug: 'how-to-build-high-converting-landing-page', title: 'How to Build a High-Converting Landing Page' },
    ],
  },
  {
    slug: 'ecommerce-website-development',
    navTitle: 'E-commerce Website Development',
    seoTitle: 'E-commerce Website Development & Online Store Agency | IgniteX',
    metaDescription:
      'Custom e-commerce website development for clothing brands, D2C labels, and retail stores. Fast storefronts, checkout, payments, and order tracking.',
    keywords: ['ecommerce website development', 'online store development company', 'custom ecommerce website India global'],
    h1: 'E-commerce Website Development Built to Showcase Brands & Convert Shoppers',
    badge: 'Online Storefronts',
    intro:
      'Modern shoppers expect instant product filtering, clear variant previews, and dependable mobile checkout. We build custom online storefronts—whether headless Next.js + Shopify or bespoke PostgreSQL/Stripe/Razorpay architectures—designed to showcase your products and simplify store management.',
    idealFor: 'Clothing & fashion labels, D2C brands, specialty retailers, and multi-category storefronts.',
    problemsSolutions: [
      {
        problem: 'Slow storefront themes and clunky mobile carts cause shoppers to abandon checkout.',
        solution: 'Streamlined product pages, instant attribute filtering, and fast responsive cart/checkout flows.',
      },
      {
        problem: 'Store teams struggle with fragmented inventory, coupon rules, and order status updates.',
        solution: 'Clean admin dashboards, structured shipping zones, promo codes, and order tracking integration.',
      },
    ],
    featuresTitle: 'E-commerce Storefront Features',
    featuresNote: 'Configured according to catalogue size, payment gateways, and shipping workflows.',
    features: [
      { name: 'Product Catalogues & Smart Filters', description: 'Category navigation, size/color variants, search, and clean product detail galleries.' },
      { name: 'Cart & Checkout Flows', description: 'Minimal-friction shopping cart, address validation, and mobile-optimized checkout.' },
      { name: 'Payment Gateway & Coupons', description: 'Integration readiness for Stripe, Razorpay, UPI, cards, and promo discounts.' },
      { name: 'Shipping, Inventory & Order Tracking', description: 'Configurable shipping rules, stock management, and customer order status views.' },
      { name: 'Store Admin Dashboard', description: 'Manage products, orders, categories, and customer records smoothly.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'Shopify Storefront API', 'Stripe / Razorpay', 'PostgreSQL', 'Tailwind CSS'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Should we build on Shopify or a custom Next.js storefront?',
        answer: 'Shopify is great for rapid standard retail setups, while headless Next.js + Shopify or a custom store gives unmatched speed, UX control, and custom workflows.',
      },
      {
        question: 'Can you integrate Indian and international payment gateways?',
        answer: 'Yes. Depending on your region, we support Stripe, Razorpay, PayU, and standard international/Indian checkout methods.',
      },
    ],
    relatedServices: [
      { slug: 'website-development', label: 'Website Development' },
      { slug: 'landing-page-development', label: 'Landing Page Development' },
      { slug: 'web-application-development', label: 'Custom Web Applications' },
    ],
    relatedBlogs: [
      { slug: 'ecommerce-website-development-complete-guide', title: 'E-commerce Website Development: Complete Business Guide' },
      { slug: 'essential-features-successful-online-shopping-website', title: 'Essential Features of a Successful Online Shopping Website' },
      { slug: 'how-to-build-online-store-clothing-brand', title: 'How to Build an Online Store for Your Clothing Brand' },
    ],
  },
  {
    slug: 'business-website-development',
    navTitle: 'Business Website Development',
    seoTitle: 'Business Website Development Company for SMEs & Services | IgniteX',
    metaDescription:
      'Professional business website development that builds credibility, showcases services, and captures qualified enquiries for SMEs worldwide.',
    keywords: ['business website development', 'small business website design', 'service business web development'],
    h1: 'Business Website Development That Turns Visitors Into Qualified Enquiries',
    badge: 'SME & Service Firms',
    intro:
      'A credible business website should answer three buyer questions within five seconds: what you do, who you help, and how to take the next step. IgniteX creates clean, dependable business websites built for long-term lead generation and brand trust.',
    idealFor: 'SMEs, consultants, travel agencies, service providers, and regional businesses scaling online.',
    problemsSolutions: [
      {
        problem: 'Outdated static websites fail to build trust with new corporate or international buyers.',
        solution: 'Clean modern design, clear service architecture, verified testimonials, and structured portfolio proof.',
      },
      {
        problem: 'Enquiries get buried in unmonitored inboxes without attribution.',
        solution: 'Direct lead capture forms, WhatsApp integration, and GA4 conversion tracking.',
      },
    ],
    featuresTitle: 'Business Website Capabilities',
    featuresNote: 'Every feature aligns with your sales motion and buyer expectations.',
    features: [
      { name: 'Clear Homepage & Service Architecture', description: 'Structured service pages explaining outcomes, scope, and ideal buyer fit.' },
      { name: 'About, Team & Credibility Proof', description: 'Authentic company narrative, team profiles, and verified case studies.' },
      { name: 'Lead Capture & WhatsApp Integration', description: 'Easy contact options built for high enquiry completion on desktop and mobile.' },
      { name: 'SEO & Analytics Foundations', description: 'Search-ready markup and traffic/conversion measurement from day one.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / CMS'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'What pages does a standard business website need?',
        answer: 'Typically Home, About, individual Service pages, Portfolio/Case Studies, Blog/Resources, Contact, and Privacy/Terms pages.',
      },
      {
        question: 'Can we update text and blog posts ourselves later?',
        answer: 'Yes. We structure clean markdown/MDX or CMS-backed workflows so your team can update copy and publish articles easily.',
      },
    ],
    relatedServices: [
      { slug: 'corporate-website-development', label: 'Corporate Website Development' },
      { slug: 'website-development', label: 'Custom Website Development' },
      { slug: 'landing-page-development', label: 'Landing Page Development' },
    ],
    relatedBlogs: [
      { slug: 'how-ignitex-built-home-furnishing-website-nivas-jamshedpur', title: 'How IgniteX Built a Home Furnishing Website for NIVAS, Jamshedpur' },
      { slug: '15-essential-features-modern-business-website', title: '15 Essential Features Every Modern Business Website Should Have' },
      { slug: 'why-businesses-should-invest-professional-website-development', title: 'Why Businesses Should Invest in Professional Website Development' },
    ],
  },
  {
    slug: 'corporate-website-development',
    navTitle: 'Corporate Website Development',
    seoTitle: 'Corporate & Enterprise Website Development Agency | IgniteX',
    metaDescription:
      'Minimal, high-trust corporate website development for consulting firms, B2B organizations, manufacturers, and international enterprises.',
    keywords: ['corporate website development', 'enterprise web design agency', 'B2B corporate website development'],
    h1: 'Corporate Website Development Designed for Executive Credibility & Global Reach',
    badge: 'B2B & Advisory',
    intro:
      'Corporate buyers, enterprise procurement teams, and international partners expect precision. IgniteX builds restrained, authoritative corporate websites with crisp typography, structured capabilities, verified case evidence, and rock-solid technical performance.',
    idealFor: 'Advisory firms, B2B manufacturers, fintech/IT providers, NGOs, and multi-office companies.',
    problemsSolutions: [
      {
        problem: 'Over-designed, slow corporate websites dilute authority and confuse stakeholders.',
        solution: 'Minimal editorial design hierarchy inspired by modern B2B standards with fast page transitions.',
      },
      {
        problem: 'Strict security, privacy, and accessibility expectations are overlooked by generic templates.',
        solution: 'Hardened HTTP security headers, GDPR/DPDP-aware consent forms, and accessible DOM semantics.',
      },
    ],
    featuresTitle: 'Corporate Digital Architecture',
    featuresNote: 'Structured around stakeholder clarity, compliance, and B2B lead routing.',
    features: [
      { name: 'Practice Area & Solution Pages', description: 'Deep-dive pages addressing sector problems and technical capabilities.' },
      { name: 'Case Studies & Leadership Profiles', description: 'Verified work documentation and executive bio presentation.' },
      { name: 'RFP / Consultation Workflows', description: 'Tailored B2B enquiry routing with region, budget, and timeline fields.' },
      { name: 'Enterprise Performance & Hardening', description: 'CSP/HSTS security readiness, low JS footprint, and clean indexing.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'Headless CMS'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can you integrate with existing HubSpot, Salesforce, or internal CRMs?',
        answer: 'Yes. Enquiries can integrate via clean webhooks or API endpoints into your existing CRM alongside GrowthOS.',
      },
    ],
    relatedServices: [
      { slug: 'business-website-development', label: 'Business Website Development' },
      { slug: 'web-application-development', label: 'Web Application Development' },
      { slug: 'website-development', label: 'Custom Website Development' },
    ],
    relatedBlogs: [
      { slug: 'how-to-choose-right-website-development-company', title: 'How to Choose the Right Website Development Company' },
      { slug: 'website-design-trends-businesses-2027', title: 'Website Design Trends for Businesses in 2027' },
    ],
  },
  {
    slug: 'school-website-development',
    navTitle: 'School Website Development',
    seoTitle: 'School Website Development & Admissions Portal Solutions | IgniteX',
    metaDescription:
      'Modern school website development featuring admissions enquiry forms, curriculum, faculty, announcements, galleries, and optional parent/fee portals.',
    keywords: ['school website development', 'school web design company', 'school admissions website India'],
    h1: 'School Website Development Built for Parent Trust & Smooth Admissions',
    badge: 'K-12 & Academies',
    intro:
      'Parents choosing a school form their first impression online. IgniteX designs clear, welcoming school websites that showcase leadership, curriculum, safety, campus facilities, notices, and direct admissions enquiry forms—plus optional student/parent portals and online fee payment workflows.',
    idealFor: 'K-12 schools, CBSE/ICSE/IB institutions, international academies, and preschools.',
    problemsSolutions: [
      {
        problem: 'Parents give up searching for admissions dates, transport, or fee guidance on cluttered sites.',
        solution: 'Clear Admissions Hub, FAQ structure, and mobile-ready enquiry forms.',
      },
      {
        problem: 'Notices, exam timetables, and event photos are hard for school staff to post quickly.',
        solution: 'Simple noticeboard and gallery update workflows designed for school administrators.',
      },
    ],
    featuresTitle: 'Potential School Website Capabilities',
    featuresNote: 'Modular capabilities chosen to match your school’s operational needs.',
    features: [
      { name: 'Homepage, About & Principal’s Message', description: 'Warm institutional storytelling, vision, and faculty introduction.' },
      { name: 'Admissions & Enquiry Forms', description: 'Structured student admissions requests with grade, parent contact, and tour booking.' },
      { name: 'Courses, Curriculum & Facilities', description: 'Clear academic breakdown, labs, library, sports, and campus infrastructure pages.' },
      { name: 'Events, News & Announcements', description: 'Updatable circulars, holiday calendars, and achievement highlights.' },
      { name: 'Gallery & Parent Testimonials', description: 'Organized campus event albums and verified community feedback.' },
      { name: 'Optional Parent Portal & Online Fee Payment', description: 'Role-protected login workflows and payment gateway integration where required.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS', 'Secure Role Auth'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can we start with an informational and admissions site and add a parent portal later?',
        answer: 'Yes. We architect school websites modularly so you can launch admissions and announcements first, then activate parent logins or fee payments when needed.',
      },
    ],
    relatedServices: [
      { slug: 'college-website-development', label: 'College Website Development' },
      { slug: 'university-website-development', label: 'University Website Development' },
      { slug: 'web-application-development', label: 'Custom EdTech Platforms' },
    ],
    relatedBlogs: [
      { slug: 'why-every-school-needs-professional-website', title: 'Why Every School Needs a Professional Website' },
      { slug: 'essential-features-modern-school-website', title: 'Essential Features of a Modern School Website' },
    ],
  },
  {
    slug: 'college-website-development',
    navTitle: 'College Website Development',
    seoTitle: 'College Website Development & Academic Portal Agency | IgniteX',
    metaDescription:
      'Custom college website development with department pages, programme eligibility, faculty directories, placements, notices, and admissions workflows.',
    keywords: ['college website development', 'higher education web design', 'college admissions portal development'],
    h1: 'College Website Development for Clear Programmes, Faculty Proof & Higher Admissions',
    badge: 'Colleges & Institutes',
    intro:
      'Students and parents evaluating colleges need instant answers on degrees, syllabus structure, faculty experience, campus life, and placements. IgniteX engineers fast, searchable college websites built to simplify academic discovery and drive online applications.',
    idealFor: 'Degree colleges, engineering/management institutes, polytechnics, and professional academies.',
    problemsSolutions: [
      {
        problem: 'Dense static pages and broken brochure links frustrate prospective applicants on mobile.',
        solution: 'Filterable department and programme pages with clear eligibility, duration, and enquiry pathways.',
      },
      {
        problem: 'Accreditation committees and recruiters struggle to inspect faculty and placement records.',
        solution: 'Dedicated structured directories for faculty profiles, labs, IQAC/statutory disclosures, and placement highlights.',
      },
    ],
    featuresTitle: 'College Website Modules',
    featuresNote: 'Configured per academic structure and admissions cycle.',
    features: [
      { name: 'Department & Programme Pages', description: 'Course structure, eligibility criteria, career outcomes, and brochure downloads.' },
      { name: 'Admissions & Application Flow', description: 'Step-by-step admissions calendar and direct online application/enquiry capture.' },
      { name: 'Faculty Profiles & Campus Facilities', description: 'Organized faculty bios, qualifications, laboratories, hostels, and library hubs.' },
      { name: 'Placement, Events & Noticeboard', description: 'Recruiter highlights, campus news, exam notices, and optional student portals.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can different academic departments maintain their own notices or faculty lists?',
        answer: 'Yes. Role-based content workflows allow central or department coordinators to keep notices and academic schedules updated.',
      },
    ],
    relatedServices: [
      { slug: 'university-website-development', label: 'University Website Development' },
      { slug: 'school-website-development', label: 'School Website Development' },
      { slug: 'web-application-development', label: 'Student Portals & Web Apps' },
    ],
    relatedBlogs: [
      { slug: 'college-website-development-features-admissions-portals', title: 'College Website Development: Features, Admissions & Student Portals' },
      { slug: 'what-should-university-website-include', title: 'What Should a University Website Include?' },
    ],
  },
  {
    slug: 'university-website-development',
    navTitle: 'University Website Development',
    seoTitle: 'University Website Architecture & Digital Campus Development | IgniteX',
    metaDescription:
      'Scalable university website development supporting multi-faculty programmes, research centres, global admissions, accessibility, and student portals.',
    keywords: ['university website development', 'higher education web development agency', 'university portal architecture'],
    h1: 'University Website Development Engineered for Multi-Faculty Scale & Global Reach',
    badge: 'Universities & Campuses',
    intro:
      'Universities serve domestic applicants, international students, researchers, alumni, and accreditation bodies simultaneously. IgniteX designs scalable digital platforms that unify faculties, degree search, research showcases, global admissions, and student portal integrations.',
    idealFor: 'Public and private universities, deemed institutions, and multi-campus higher education groups.',
    problemsSolutions: [
      {
        problem: 'Hundreds of uncoordinated pages cause broken links, slow speeds, and inconsistent branding.',
        solution: 'Component-driven Next.js architecture enforcing consistent design systems, fast navigation, and clean URL taxonomy.',
      },
      {
        problem: 'Complex navigation hides research output and international admissions pathways.',
        solution: 'Audience-based navigation paths and accessible site-wide search.',
      },
    ],
    featuresTitle: 'University Platform Capabilities',
    featuresNote: 'Scoped cleanly for multi-department academic ecosystems.',
    features: [
      { name: 'Faculties, Schools & Programme Finder', description: 'Searchable undergraduate, postgraduate, and doctoral directories.' },
      { name: 'Research, Publications & Placements', description: 'Dedicated hubs showcasing centres of excellence, grants, and graduate outcomes.' },
      { name: 'International & Domestic Admissions', description: 'Clear guidance on eligibility, scholarships, deadlines, and campus tours.' },
      { name: 'Student Portals, Events & Notices', description: 'Secure SSO/portal integration options alongside live academic announcements.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Headless CMS', 'Accessible Design Systems'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'How do you handle accessibility for large educational websites?',
        answer: 'We build semantic landmarks, keyboard-friendly menus, high-contrast palettes, and structured alt/ARIA patterns aligned with WCAG best practices.',
      },
    ],
    relatedServices: [
      { slug: 'college-website-development', label: 'College Website Development' },
      { slug: 'school-website-development', label: 'School Website Development' },
      { slug: 'web-application-development', label: 'Web Application Development' },
    ],
    relatedBlogs: [
      { slug: 'what-should-university-website-include', title: 'What Should a University Website Include?' },
      { slug: 'college-website-development-features-admissions-portals', title: 'College Website Development: Features, Admissions & Student Portals' },
    ],
  },
  {
    slug: 'restaurant-website-development',
    navTitle: 'Restaurant Website Development',
    seoTitle: 'Restaurant Website Design & Online Ordering Development | IgniteX',
    metaDescription:
      'Restaurant website development with mobile-friendly digital menus, table reservations, online ordering integration, location hours, and reviews.',
    keywords: ['restaurant website development', 'restaurant web design company', 'online food ordering website'],
    h1: 'Restaurant Website Development That Fills Tables & Drives Direct Online Orders',
    badge: 'Dining & Hospitality',
    intro:
      'Hungry guests check your website on their phone moments before deciding where to dine or order. IgniteX builds appetizing, fast-loading restaurant websites with browsable digital menus, instant table reservations, clear opening hours, and commission-free direct ordering links.',
    idealFor: 'Fine dining restaurants, cafes, bakeries, cloud kitchens, and hospitality groups.',
    problemsSolutions: [
      {
        problem: 'Static 10MB PDF menus force guests to pinch-and-zoom on mobile and hurt local SEO.',
        solution: 'Clean, searchable HTML food menus organized by category with dietary indicators and instant loading.',
      },
      {
        problem: 'High third-party delivery commissions shrink restaurant margins.',
        solution: 'Direct online ordering and WhatsApp/table reservation flows built right into your own domain.',
      },
    ],
    featuresTitle: 'Restaurant Website Capabilities',
    featuresNote: 'Customized to dine-in, takeaway, or direct ordering models.',
    features: [
      { name: 'Digital Food Menu & Categories', description: 'Easy-to-browse Starters, Mains, Drinks, Dietary tags, and pricing.' },
      { name: 'Table Reservation Integration', description: 'Direct booking forms or seamless connection to your reservation system.' },
      { name: 'Online Ordering Readiness', description: 'Own-brand ordering workflows or clean integration with existing POS/ordering partners.' },
      { name: 'Location, Hours, Gallery & Reviews', description: 'Clickable maps, accurate hours, event/private dining info, and WhatsApp CTA.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'Tailwind CSS', 'Schema.org Restaurant Markup', 'WhatsApp / Booking APIs'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can we update menu prices and seasonal dishes easily?',
        answer: 'Yes. Menu items and prices can be managed from a simple structured table or CMS without touching code.',
      },
    ],
    relatedServices: [
      { slug: 'hotel-website-development', label: 'Hotel Website Development' },
      { slug: 'ecommerce-website-development', label: 'Online Ordering & Storefronts' },
      { slug: 'website-development', label: 'Custom Website Development' },
    ],
    relatedBlogs: [
      { slug: 'restaurant-website-design-features-attract-customers', title: 'Restaurant Website Design: Features That Attract More Customers' },
      { slug: 'how-restaurants-can-accept-online-orders-website', title: 'How Restaurants Can Accept Online Orders Through Their Website' },
    ],
  },
  {
    slug: 'gym-website-development',
    navTitle: 'Gym Website Development',
    seoTitle: 'Gym & Fitness Website Development with Trial Booking | IgniteX',
    metaDescription:
      'High-energy gym and fitness studio websites with membership plans, trainer profiles, class timetables, and instant trial session booking.',
    keywords: ['gym website development', 'fitness studio web design', 'gym membership website'],
    h1: 'Gym & Fitness Website Development That Converts Local Searches Into Memberships',
    badge: 'Gyms, Studios & Coaches',
    intro:
      'People searching for a gym compare atmosphere, equipment, class schedules, and pricing before stepping inside. IgniteX builds energetic, mobile-first fitness websites that clearly present membership plans, certified trainers, timetables, and free trial bookings.',
    idealFor: 'Commercial gyms, CrossFit boxes, yoga/pilates studios, martial arts academies, and personal trainers.',
    problemsSolutions: [
      {
        problem: 'Visitors leave when class schedules and membership packages aren’t clearly presented online.',
        solution: 'Interactive weekly class timetables and transparent plan comparisons designed for quick decisions.',
      },
      {
        problem: 'Social media DMs go cold without structured trial session capture.',
        solution: 'Instant trial pass booking forms and WhatsApp follow-up triggers connected to your CRM.',
      },
    ],
    featuresTitle: 'Gym & Fitness Website Features',
    featuresNote: 'Structured around member signups and studio programmes.',
    features: [
      { name: 'Membership Plan Comparison', description: 'Monthly, quarterly, annual, and personal training tiers clearly structured.' },
      { name: 'Trainer Profiles & Programmes', description: 'Coach certifications, transformation programmes, and specialty training tracks.' },
      { name: 'Interactive Class Schedules', description: 'Mobile-friendly daily and weekly timetables with filterable session types.' },
      { name: 'Trial Booking & Location Map', description: '1-step free trial session capture, opening hours, and WhatsApp enquiry integration.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'Tailwind CSS', 'TypeScript', 'Calendar / Lead Capture Integration'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can prospects book a free trial pass directly from the site?',
        answer: 'Yes. We include trial booking forms with date/time preferences, automated confirmations, and CRM tracking.',
      },
    ],
    relatedServices: [
      { slug: 'landing-page-development', label: 'Fitness Campaign Landing Pages' },
      { slug: 'business-website-development', label: 'Business Website Development' },
    ],
    relatedBlogs: [
      { slug: 'gym-website-development-membership-scheduling-enquiry', title: 'Gym Website Development: Membership, Scheduling & Enquiry Features' },
      { slug: 'how-to-build-high-converting-landing-page', title: 'How to Build a High-Converting Landing Page' },
    ],
  },
  {
    slug: 'healthcare-website-development',
    navTitle: 'Healthcare Website Development',
    seoTitle: 'Hospital, Clinic & Healthcare Website Development | IgniteX',
    metaDescription:
      'Trustworthy, accessible website development for hospitals, clinics, dental practices, and healthcare organizations with clear appointment pathways.',
    keywords: ['healthcare website development', 'hospital web design company', 'clinic website development'],
    h1: 'Healthcare Website Development Built for Patient Trust, Accessibility & Care Discovery',
    badge: 'Hospitals, Clinics & Health',
    intro:
      'Patients and families looking for care need calm, clear, and accessible information—not slow, confusing pages. IgniteX builds clean healthcare websites for hospitals, specialty clinics, and health organizations featuring structured departments, doctor bios, and friction-free appointment enquiries.',
    idealFor: 'Multi-specialty hospitals, dental and eye clinics, diagnostics centres, and health NGOs.',
    problemsSolutions: [
      {
        problem: 'Patients cannot quickly locate specific departments, doctor hours, or clinic addresses on mobile.',
        solution: 'Accessible department directories, clear clinic hours, click-to-call actions, and appointment request forms.',
      },
      {
        problem: 'Poor accessibility and unencrypted forms undermine patient confidence.',
        solution: 'Strict HTTPS, high-contrast readable UI, WCAG semantic structure, and explicit privacy consent.',
      },
    ],
    featuresTitle: 'Healthcare Website Capabilities',
    featuresNote: 'Engineered with patient clarity, accessibility, and privacy discipline.',
    features: [
      { name: 'Departments & Treatment Guides', description: 'Plain-language specialty pages helping patients understand care pathways.' },
      { name: 'Doctor & Specialist Directories', description: 'Qualifications, OPD timings, and consultation availability.' },
      { name: 'Appointment Request & Contact Clarity', description: 'Mobile appointment enquiry forms, emergency numbers, and map directions.' },
      { name: 'Accessibility & Speed First', description: 'Readable font scales, clean screen-reader structure, and fast load times on mobile networks.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Medical/Organization Schema', 'HTTPS Security'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Do you handle patient consent and privacy on enquiry forms?',
        answer: 'Yes. Enquiry forms collect only necessary contact details with explicit privacy consent and secure server-side handling.',
      },
    ],
    relatedServices: [
      { slug: 'corporate-website-development', label: 'Corporate & Organization Sites' },
      { slug: 'web-application-development', label: 'Patient & Health Portals' },
    ],
    relatedBlogs: [
      { slug: 'website-development-hospitals-healthcare-providers', title: 'Website Development for Hospitals and Healthcare Providers' },
      { slug: '15-essential-features-modern-business-website', title: '15 Essential Features Every Modern Website Should Have' },
    ],
  },
  {
    slug: 'real-estate-website-development',
    navTitle: 'Real Estate Website Development',
    seoTitle: 'Real Estate Website Development & Property Lead Platforms | IgniteX',
    metaDescription:
      'Custom real estate website development for builders, developers, and brokerages. Interactive project showcases, filters, brochures, and site-visit leads.',
    keywords: ['real estate website development', 'property developer web design', 'real estate lead generation website'],
    h1: 'Real Estate Website Development Engineered to Showcase Projects & Capture Buyer Leads',
    badge: 'Builders & Property Firms',
    intro:
      'Property buyers compare neighborhoods, floor plans, developer credibility, and amenities online long before scheduling a site visit. IgniteX builds high-visual, structured real estate websites that present developments clearly and funnel qualified enquiries straight to your sales team.',
    idealFor: 'Residential developers, commercial builders, property brokerages, and township projects.',
    problemsSolutions: [
      {
        problem: 'Heavy gallery images slow property pages down on mobile data connections.',
        solution: 'Optimized WebP/AVIF lazy-loaded galleries that preserve visual richness at fast speeds.',
      },
      {
        problem: 'Property enquiries leak across spreadsheets without follow-up reminders.',
        solution: 'Automated CRM lead capture with project attribution, brochure downloads, and site-visit booking.',
      },
    ],
    featuresTitle: 'Real Estate Website Features',
    featuresNote: 'Tailored for active developments and brokerage inventories.',
    features: [
      { name: 'Project Showcase & Property Filters', description: 'Filter by configuration (2/3/4 BHK, commercial), budget, status, and locality.' },
      { name: 'Floor Plans, Amenities & Brochures', description: 'Clean visual layouts with downloadable spec sheets and gated/optional leads.' },
      { name: 'Neighborhood & Map Highlights', description: 'Proximity to schools, transport, hospitals, and business hubs.' },
      { name: 'Site Visit & Callback Capture', description: 'Connected directly to GrowthOS / CRM pipelines for fast sales follow-up.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'Image Optimization', 'TypeScript', 'Tailwind CSS', 'CRM Lead Routing'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can we showcase multiple ongoing and completed residential or commercial projects?',
        answer: 'Yes. Each development gets a dedicated landing section/page with its own gallery, floor plans, specifications, and tagged enquiry form.',
      },
    ],
    relatedServices: [
      { slug: 'landing-page-development', label: 'Project Launch Landing Pages' },
      { slug: 'corporate-website-development', label: 'Developer Corporate Sites' },
    ],
    relatedBlogs: [
      { slug: 'how-professional-website-helps-real-estate-generate-leads', title: 'How a Professional Website Helps Real Estate Businesses Generate Leads' },
      { slug: 'how-to-build-high-converting-landing-page', title: 'How to Build a High-Converting Landing Page' },
    ],
  },
  {
    slug: 'hotel-website-development',
    navTitle: 'Hotel Website Development',
    seoTitle: 'Hotel, Resort & Hospitality Website Development | IgniteX',
    metaDescription:
      'Hospitality website development for boutique hotels, resorts, and sanctuary properties. Showcase rooms, amenities, galleries, and direct bookings.',
    keywords: ['hotel website development', 'resort web design agency', 'hospitality website development'],
    h1: 'Hotel & Hospitality Website Development Built for Atmosphere & Direct Bookings',
    badge: 'Hotels, Resorts & Stays',
    intro:
      'Guests booking a boutique stay or resort want to feel the atmosphere of the property—and book directly without friction. IgniteX crafts immersive, fast-loading hospitality websites that showcase suites, dining, experiences, and clean direct booking or banquet enquiry workflows.',
    idealFor: 'Boutique hotels, resorts, homestays, hospitality groups, and destination venues.',
    problemsSolutions: [
      {
        problem: 'Outdated hotel sites push guests back to high-commission third-party booking marketplaces.',
        solution: 'Prominent "Book Direct" booking links, seasonal packages, and direct group/wedding enquiry forms.',
      },
      {
        problem: 'Large room photography ruins page speed if unoptimized.',
        solution: 'Responsive progressive image delivery that feels editorial yet loads fast on mobile.',
      },
    ],
    featuresTitle: 'Hospitality Website Capabilities',
    featuresNote: 'Crafted around direct room reservations and group hospitality enquiries.',
    features: [
      { name: 'Room & Suite Detail Showcases', description: 'Curated galleries, occupancy notes, amenities, and seasonal offer highlights.' },
      { name: 'Booking Engine & Banquet Enquiries', description: 'Direct booking integration alongside conference, wedding, and group event forms.' },
      { name: 'Dining, Wellness & Local Guides', description: 'Editorial storytelling around your property’s signature experiences.' },
      { name: 'Multilingual & International Clarity', description: 'Clean typography and fast edge delivery for travelers worldwide.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'Tailwind CSS', 'Framer Motion', 'Booking Engine Integration'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can our hotel website connect to our existing channel manager or booking engine?',
        answer: 'Yes. We link or embed standard hospitality booking engines smoothly while preserving direct enquiry tracking.',
      },
    ],
    relatedServices: [
      { slug: 'restaurant-website-development', label: 'Restaurant Website Development' },
      { slug: 'corporate-website-development', label: 'Hospitality Advisory Sites' },
    ],
    relatedBlogs: [
      { slug: 'restaurant-website-design-features-attract-customers', title: 'Hospitality & Restaurant Website Design Features' },
      { slug: 'website-design-trends-businesses-2027', title: 'Website Design Trends for Businesses in 2027' },
    ],
  },
  {
    slug: 'web-application-development',
    navTitle: 'Web Application Development',
    seoTitle: 'Custom Web Application & SaaS Portal Development | IgniteX',
    metaDescription:
      'Full-stack custom web application development, client portals, CRM dashboards, booking engines, and SaaS platforms engineered in Next.js & PostgreSQL.',
    keywords: ['web application development', 'custom SaaS development agency', 'Next.js PostgreSQL web app development'],
    h1: 'Custom Web Application Development Built for Real Operational Workflows',
    badge: 'Portals, SaaS & Dashboards',
    intro:
      'When off-the-shelf tools cannot match your business workflow, spreadsheets take over and teams slow down. IgniteX engineers secure, full-stack custom web applications—client portals, internal CRMs, EdTech systems, booking engines, and AI-assisted business dashboards.',
    idealFor: 'SaaS startups, schools/institutions needing portals, B2B operations, and multi-team organizations.',
    problemsSolutions: [
      {
        problem: 'Disconnected tools and manual spreadsheets create data silos and errors.',
        solution: 'Unified PostgreSQL-backed web apps with role-based permissions, audit trails, and clean interfaces.',
      },
      {
        problem: 'Prototypes break under real users because auth, validation, and data modeling were rushed.',
        solution: 'Strict TypeScript validation, parameterized SQL, RBAC security, and automated test coverage.',
      },
    ],
    featuresTitle: 'Custom Web App Engineering',
    featuresNote: 'Architected for maintainability, security, and team usability.',
    features: [
      { name: 'Role-Based Auth & User Management', description: 'Secure authentication, sessions, team roles, and server-side access checks.' },
      { name: 'Relational Database Architecture', description: 'Normalized PostgreSQL schemas, transactions, migrations, and fast queries.' },
      { name: 'Workflows, Automation & AI Integration', description: 'Automated notifications, background jobs, file storage, and LLM capabilities where helpful.' },
      { name: 'Reporting & Admin Dashboards', description: 'Real-time operational metrics, CSV/PDF exports, and global search.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Next.js', 'React', 'TypeScript', 'PostgreSQL (Neon / Supabase)', 'FastAPI / Node.js', 'Tailwind CSS'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can you build a custom internal dashboard or client portal alongside our marketing website?',
        answer: 'Yes. Just like IgniteX GrowthOS and EduTrack, we can unify your public SEO site and private authenticated application under one domain cleanly.',
      },
    ],
    relatedServices: [
      { slug: 'website-development', label: 'Custom Website Development' },
      { slug: 'ecommerce-website-development', label: 'E-commerce Platforms' },
      { slug: 'corporate-website-development', label: 'Corporate Websites' },
    ],
    relatedBlogs: [
      { slug: 'custom-website-development-vs-wordpress', title: 'Custom Website Development vs WordPress: Which Is Better?' },
      { slug: 'how-much-does-website-development-cost-2026', title: 'How Much Does Website Development Cost in 2026?' },
    ],
  },
  {
    slug: 'salesforce-development',
    navTitle: 'Salesforce Development',
    seoTitle: 'Salesforce Development, LWC & Website CRM Integration | IgniteX',
    metaDescription:
      'Custom Salesforce development, Sales & Service Cloud setup, Lightning Web Components, Apex automation, and website-to-Salesforce API integrations by IgniteX.',
    keywords: [
      'Salesforce development agency',
      'Salesforce CRM integration India',
      'Lightning Web Components developer',
      'Website to Salesforce lead integration',
    ],
    h1: 'Salesforce Development & Website-to-CRM Integrations Built for Operational Clarity',
    badge: 'Salesforce & CRM Engineering',
    intro:
      'Disconnected marketing forms, messy custom fields, and manual spreadsheet imports slow down sales teams. IgniteX provides practical Salesforce engineering—from Sales and Service Cloud configuration, Lightning Web Components (LWC), and Apex / Flow automation to real-time REST integrations connecting your website directly into Salesforce.',
    idealFor: 'B2B sales organizations, education admissions teams, real estate developers, and service businesses scaling on Salesforce.',
    problemsSolutions: [
      {
        problem: 'Website enquiries sit in email inboxes instead of entering Salesforce Leads with attribution.',
        solution: 'Secure server-side API integrations sync validated website leads, UTM parameters, and follow-up tasks directly into Salesforce.',
      },
      {
        problem: 'Over-customized orgs become hard to maintain with duplicate records and slow workflows.',
        solution: 'Clean Flow Builder orchestration, modular Apex/LWC code, duplicate matching rules, and least-privilege permission sets.',
      },
    ],
    featuresTitle: 'Salesforce Engineering Capabilities',
    featuresNote: 'Tailored around your active Salesforce org and licensing.',
    features: [
      { name: 'Sales & Service Cloud Configuration', description: 'Clean Lead, Account, Contact, Opportunity, and Case object setup aligned to your sales stages.' },
      { name: 'Lightning Web Components (LWC) & Apex', description: 'Custom UI components, triggers, batch jobs, and test coverage engineered cleanly.' },
      { name: 'Website & Third-Party API Sync', description: 'Connect Next.js websites, payment webhooks, and external tools into Salesforce via REST APIs.' },
      { name: 'Flow Automation & Role Security', description: 'Assignment rules, approval workflows, duplicate rules, and audit-ready permission sets.' },
    ],
    processSteps: STANDARD_PROCESS,
    technologies: ['Salesforce Sales & Service Cloud', 'Lightning Web Components', 'Apex & Flow Builder', 'Salesforce REST API', 'Next.js Integrations'],
    engineeringStandards: STANDARD_ENGINEERING,
    faqs: [
      {
        question: 'Can you connect our existing business website forms directly to Salesforce Leads?',
        answer: 'Yes. We implement authenticated server-side integrations (with spam protection, field mapping, and UTM capture) so valid enquiries enter Salesforce automatically.',
      },
      {
        question: 'Do you configure Salesforce alongside custom web portals or client dashboards?',
        answer: 'Yes. Many teams pair a fast public Next.js website or client portal with Salesforce as their core internal CRM—keeping customer UX fast while centralizing sales operations.',
      },
    ],
    relatedServices: [
      { slug: 'web-application-development', label: 'Custom Web Applications' },
      { slug: 'corporate-website-development', label: 'Corporate Website Development' },
      { slug: 'website-development', label: 'Website Development' },
    ],
    relatedBlogs: [
      { slug: 'how-to-choose-right-website-development-company', title: 'How to Choose the Right Website Development Company' },
      { slug: 'how-much-does-website-development-cost-2026', title: 'How Much Does Website Development Cost in 2026?' },
    ],
  },
];

export function getWebsiteServiceBySlug(slug: string): WebsiteServiceConfig | undefined {
  return WEBSITE_SERVICES.find((s) => s.slug === slug);
}
