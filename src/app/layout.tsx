import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://lockinexchange.com'),
  title: {
    default: 'LOCK IN EXCHANGE — Have Something. Need Something. Exchange Something.',
    template: '%s | LOCK IN EXCHANGE',
  },
  description:
    'Discover a smarter way to find what you need. Offer something you have, connect with people who have what you want, and make a cashless exchange happen.',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    type: 'website',
    siteName: 'LOCK IN EXCHANGE',
    title: 'LOCK IN EXCHANGE — Global Barter & Exchange Ecosystem',
    description: 'Have Something. Need Something. Exchange Something.',
    url: 'https://lockinexchange.com',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LOCK IN EXCHANGE',
    description: 'Have Something. Need Something. Exchange Something.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'LOCK IN EXCHANGE',
    alternateName: 'EX',
    url: 'https://lockinexchange.com',
    logo: 'https://lockinexchange.com/icon.svg',
    slogan: 'Have Something. Need Something. Exchange Something.',
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'LOCK IN EXCHANGE',
    url: 'https://lockinexchange.com',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://lockinexchange.com/explore?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify([orgJsonLd, websiteJsonLd]) }}
        />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
