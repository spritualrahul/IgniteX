import type { Metadata } from 'next';
import { Inter, Poppins, Oswald, Nunito } from 'next/font/google';
import './globals.css';
import { GTMProvider, GTMNoScript } from '@/components/GTMProvider';
import { OrganizationSchema, WebSiteSchema, LocalBusinessSchema } from '@/components/JsonLd';
import PublicShell from '@/components/PublicShell';


// Configure fonts
const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const poppins = Poppins({
  weight: ['600', '700'],
  subsets: ['latin'],
  variable: '--font-poppins',
  display: 'swap',
});

const oswald = Oswald({
  weight: ['400', '600', '700'],
  subsets: ['latin'],
  variable: '--font-oswald',
  display: 'swap',
});

const nunito = Nunito({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-nunito',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'IgniteX | Website Development, E-commerce & Landing Page Agency',
    template: '%s | IgniteX',
  },
  description:
    'IgniteX designs, develops and delivers high-performing websites, landing pages, e-commerce stores and custom web solutions for businesses, institutions and brands worldwide.',
  keywords: [
    'website development agency',
    'custom website development company',
    'business website development',
    'ecommerce website development',
    'landing page development agency',
    'school website development',
    'college website development',
    'restaurant website design',
    'healthcare website development',
    'real estate website development',
    'website development agency India',
    'website development company Jamshedpur Ranchi Dhanbad Chaibasa Seraikela',
    'Salesforce development and CRM integration India',
    'technical SEO services India global',
    'web application development Next.js',
    'IgniteX',
  ],
  authors: [{ name: 'IgniteX Team' }],
  creator: 'IgniteX',
  publisher: 'IgniteX',
  metadataBase: new URL('https://www.ignitexsolution.com'),
  openGraph: {
    title: 'IgniteX | Websites That Build Trust. Digital Experiences That Drive Growth.',
    description:
      'High-performing websites, landing pages, e-commerce stores, and custom web applications for businesses and institutions worldwide.',
    url: 'https://www.ignitexsolution.com',
    siteName: 'IgniteX',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'IgniteX — Website Development & Digital Solutions Agency',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'IgniteX | Website Development, E-commerce & Landing Page Agency',
    description:
      'High-performing business websites, e-commerce stores, landing pages, and custom web solutions built for global growth.',
    images: ['/images/twitter-image.jpg'],
    creator: '@ignitex',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'google5396855dfc341632',
  },
  category: 'technology',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <GTMProvider />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="icon" href="/icons/icon-48x48.png" type="image/png" sizes="48x48" />
        <link rel="icon" href="/icons/icon-96x96.png" type="image/png" sizes="96x96" />
        <link rel="icon" href="/icons/icon-192x192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#dc2626" />
        <meta name="msapplication-TileColor" content="#ffffff" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        
        {/* Structured Data - JSON-LD */}
        <OrganizationSchema />
        <WebSiteSchema />
        <LocalBusinessSchema />
      </head>
      <body className={`${inter.variable} ${poppins.variable} ${oswald.variable} ${nunito.variable} font-sans antialiased text-gray-900 bg-white`}>
        <GTMNoScript />
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}
